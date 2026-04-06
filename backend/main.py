from collections import defaultdict
from copy import deepcopy
from datetime import date, datetime, timedelta
import hashlib
import json
import secrets
from typing import Dict, Optional

import pymysql
from fastapi import Depends, FastAPI, Header, HTTPException, Query, WebSocket, WebSocketDisconnect, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

try:
    from settings import settings
except ImportError:
    from backend.settings import settings

app = FastAPI(title=settings.app_name)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)

connections_by_room: Dict[str, Dict[WebSocket, dict]] = defaultdict(dict)
room_state_by_room: Dict[str, dict] = defaultdict(lambda: {'segments': [], 'stickers': []})


def get_default_room_state():
    return {'segments': [], 'stickers': []}


def get_room_state(room_id: str):
    if room_id not in room_state_by_room:
        room_state_by_room[room_id] = get_default_room_state()
    return room_state_by_room[room_id]


def reset_room_state(room_id: str):
    room_state_by_room[room_id] = get_default_room_state()


def append_room_segments(room_id: str, segments):
    state = get_room_state(room_id)
    state['segments'].extend(segments)
    if len(state['segments']) > 6000:
        state['segments'] = state['segments'][-6000:]


def upsert_room_sticker(room_id: str, sticker_payload: dict):
    state = get_room_state(room_id)
    sticker_id = sticker_payload.get('instanceId') or sticker_payload.get('id')
    if not sticker_id:
        return
    existing_index = next((index for index, item in enumerate(state['stickers']) if item.get('instanceId') == sticker_id), -1)
    if existing_index >= 0:
        state['stickers'][existing_index] = {**state['stickers'][existing_index], **sticker_payload}
    else:
        state['stickers'].append(sticker_payload)


def remove_room_sticker(room_id: str, sticker_id: str):
    state = get_room_state(room_id)
    state['stickers'] = [item for item in state['stickers'] if item.get('instanceId') != sticker_id]


def build_state_sync_message(room_id: str):
    return json.dumps({'type': 'state_sync', 'payload': deepcopy(get_room_state(room_id))}, ensure_ascii=False)


def ensure_db_credentials():
    settings.validate()


class RegisterPayload(BaseModel):
    username: str = Field(min_length=3, max_length=32)
    display_name: str = Field(min_length=2, max_length=32)
    password: str = Field(min_length=6, max_length=64)
    region: str = Field(default='河北乡村')
    age_group: str = Field(default='小学低年级')
    role: str = Field(default='student')


class LoginPayload(BaseModel):
    username: str
    password: str


class LobbyPayload(BaseModel):
    title: str = Field(min_length=2, max_length=80)
    description: str = Field(default='')
    schedule_label: str = Field(min_length=2, max_length=80)
    age_group: str = Field(default='小学低年级')
    category: str = Field(default='课程合画')
    region: str = Field(default='河北乡村 × 上海城市')
    keyword: str = Field(default='一起画出家乡的美景')
    capacity: int = Field(default=30, ge=2, le=99)
    cover_key: str = Field(default='mill-room')


class AssistantPayload(BaseModel):
    message: str = Field(default='')


class RedeemPayload(BaseModel):
    item_id: str


class MessagePayload(BaseModel):
    message: str = Field(default='')


CREATE_TABLES_SQL = [
    """
    CREATE TABLE IF NOT EXISTS users (
        id BIGINT PRIMARY KEY AUTO_INCREMENT,
        username VARCHAR(32) NOT NULL UNIQUE,
        display_name VARCHAR(32) NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(16) NOT NULL DEFAULT 'student',
        region VARCHAR(64) NOT NULL DEFAULT '河北乡村',
        age_group VARCHAR(32) NOT NULL DEFAULT '小学低年级',
        points INT NOT NULL DEFAULT 120,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    """,
    """
    CREATE TABLE IF NOT EXISTS user_sessions (
        id BIGINT PRIMARY KEY AUTO_INCREMENT,
        user_id BIGINT NOT NULL,
        token_hash VARCHAR(128) NOT NULL UNIQUE,
        expires_at DATETIME NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    """,
    """
    CREATE TABLE IF NOT EXISTS lobbies (
        room_code VARCHAR(64) PRIMARY KEY,
        title VARCHAR(80) NOT NULL,
        description TEXT NOT NULL,
        schedule_label VARCHAR(80) NOT NULL,
        age_group VARCHAR(32) NOT NULL,
        category VARCHAR(32) NOT NULL,
        region VARCHAR(128) NOT NULL,
        keyword_text VARCHAR(120) NOT NULL,
        joined_count INT NOT NULL DEFAULT 0,
        capacity INT NOT NULL DEFAULT 30,
        progress INT NOT NULL DEFAULT 0,
        is_featured TINYINT(1) NOT NULL DEFAULT 0,
        cover_key VARCHAR(64) NOT NULL DEFAULT 'mill-room',
        created_by BIGINT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    """,
    """
    CREATE TABLE IF NOT EXISTS challenges (
        id BIGINT PRIMARY KEY AUTO_INCREMENT,
        room_code VARCHAR(64) NOT NULL,
        title VARCHAR(80) NOT NULL,
        description TEXT NOT NULL,
        materials_json JSON NOT NULL,
        reward_points INT NOT NULL DEFAULT 50,
        cover_key VARCHAR(64) NOT NULL DEFAULT 'challenge-garden',
        active_date DATE NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    """,
    """
    CREATE TABLE IF NOT EXISTS shop_items (
        item_id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(80) NOT NULL,
        category VARCHAR(32) NOT NULL,
        points_cost INT NOT NULL,
        description VARCHAR(255) NOT NULL,
        image_key VARCHAR(64) NOT NULL,
        stock INT NOT NULL DEFAULT 999,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    """,
    """
    CREATE TABLE IF NOT EXISTS stickers (
        sticker_id VARCHAR(64) PRIMARY KEY,
        label VARCHAR(32) NOT NULL,
        color VARCHAR(16) NOT NULL,
        asset_key VARCHAR(64) NOT NULL,
        category VARCHAR(32) NOT NULL,
        sort_order INT NOT NULL DEFAULT 0,
        enabled TINYINT(1) NOT NULL DEFAULT 1
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    """,
    """
    CREATE TABLE IF NOT EXISTS artworks (
        id BIGINT PRIMARY KEY AUTO_INCREMENT,
        room_code VARCHAR(64) NOT NULL,
        user_id BIGINT NOT NULL,
        title VARCHAR(120) NOT NULL,
        snapshot_url VARCHAR(255) NOT NULL DEFAULT '',
        stroke_count INT NOT NULL DEFAULT 0,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    """,
    """
    CREATE TABLE IF NOT EXISTS chat_messages (
        id BIGINT PRIMARY KEY AUTO_INCREMENT,
        room_code VARCHAR(64) NOT NULL,
        user_id BIGINT NOT NULL,
        content VARCHAR(255) NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    """,
    """
    CREATE TABLE IF NOT EXISTS point_redemptions (
        id BIGINT PRIMARY KEY AUTO_INCREMENT,
        user_id BIGINT NOT NULL,
        item_id VARCHAR(64) NOT NULL,
        points_cost INT NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (item_id) REFERENCES shop_items(item_id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    """,
]


SEEDED_USERS = [
    {
        'username': 'teacher_demo',
        'display_name': '张老师',
        'password': 'demo123456',
        'role': 'teacher',
        'region': '河北乡村',
        'age_group': '小学高年级',
        'points': 420,
    },
    {
        'username': 'student_demo',
        'display_name': '小画家',
        'password': 'demo123456',
        'role': 'student',
        'region': '河南乡村',
        'age_group': '小学低年级',
        'points': 260,
    },
]

SEEDED_LOBBIES = [
    {
        'room_code': 'mill-room',
        'title': '共画家乡的老磨坊',
        'description': '和城市伙伴一起画出乡村记忆里的老磨坊与田埂小路。',
        'schedule_label': '今天 14:00-15:30',
        'age_group': '小学高年级',
        'category': '课程合画',
        'region': '河北乡村 × 上海城市',
        'keyword_text': '一起画出乡村记忆',
        'joined_count': 22,
        'capacity': 30,
        'progress': 74,
        'is_featured': 1,
        'cover_key': 'mill-room',
    },
    {
        'room_code': 'festival-room',
        'title': '节日涂色大挑战',
        'description': '围绕节日主题进行涂色与合作创作，适合幼儿园及低年级。',
        'schedule_label': '明天 10:00-11:00',
        'age_group': '幼儿园',
        'category': '节日活动',
        'region': '河南乡村 × 杭州城市',
        'keyword_text': '一起庆祝节日吧',
        'joined_count': 16,
        'capacity': 24,
        'progress': 67,
        'is_featured': 1,
        'cover_key': 'festival-room',
    },
    {
        'room_code': 'hometown-room',
        'title': '我的家乡风景画',
        'description': '画出山坡、稻田、河流和老房子，分享你的家乡故事。',
        'schedule_label': '近七天 15:30-17:00',
        'age_group': '小学全年级',
        'category': '自由创作',
        'region': '四川乡村 × 北京城市',
        'keyword_text': '分享你最爱的家乡景色',
        'joined_count': 18,
        'capacity': 35,
        'progress': 52,
        'is_featured': 1,
        'cover_key': 'hometown-room',
    },
    {
        'room_code': 'free-room',
        'title': '自由创作房间',
        'description': '随时进入，一起画太阳、菜园、小动物和家乡地标。',
        'schedule_label': '全天开放',
        'age_group': '小学低年级',
        'category': '自由创作',
        'region': '全国共享',
        'keyword_text': '不用等待马上开始',
        'joined_count': 8,
        'capacity': 40,
        'progress': 20,
        'is_featured': 0,
        'cover_key': 'hometown-room',
    },
    {
        'room_code': 'daily-challenge-room',
        'title': '每日一画：画自家菜园',
        'description': '画出菜园里的番茄、玉米、南瓜和小路。',
        'schedule_label': '今日挑战',
        'age_group': '小学低年级',
        'category': '课程合画',
        'region': '乡村校园推荐',
        'keyword_text': '画自家菜园',
        'joined_count': 14,
        'capacity': 36,
        'progress': 38,
        'is_featured': 0,
        'cover_key': 'festival-room',
    },
]

SEEDED_CHALLENGES = [
    {
        'room_code': 'daily-challenge-room',
        'title': '画自家菜园',
        'description': '今天的挑战是画出你家菜园里的蔬菜。你可以画红红的西红柿、绿油油的青菜，或者金黄的南瓜，还可以贴上小鸡、小树和稻穗贴纸。',
        'materials_json': json.dumps(['乡村素材', '动物贴纸', '装饰花边', '水彩笔刷'], ensure_ascii=False),
        'reward_points': 50,
        'cover_key': 'challenge-garden',
        'active_date': date.today().isoformat(),
    }
]

SEEDED_SHOP_ITEMS = [
    {'item_id': 'stationery-1', 'name': '彩色铅笔套装', 'category': '文具类', 'points_cost': 200, 'description': '12 色铅笔，适合课堂与课后创作。', 'image_key': 'stationery-1', 'stock': 20},
    {'item_id': 'stationery-2', 'name': '可爱绘画本', 'category': '文具类', 'points_cost': 150, 'description': '厚纸绘画本，适合蜡笔和马克笔。', 'image_key': 'stationery-2', 'stock': 25},
    {'item_id': 'stationery-3', 'name': '儿童水彩颜料', 'category': '文具类', 'points_cost': 250, 'description': '柔和显色，适合低龄孩子使用。', 'image_key': 'stationery-3', 'stock': 18},
    {'item_id': 'ai-1', 'name': '云朵帽子装扮', 'category': 'AI装扮', 'points_cost': 120, 'description': '给 AI 小助手换上云朵帽子。', 'image_key': 'ai-1', 'stock': 999},
    {'item_id': 'ai-2', 'name': '星星背包装扮', 'category': 'AI装扮', 'points_cost': 180, 'description': '让 AI 小助手背上星星小背包。', 'image_key': 'ai-2', 'stock': 999},
    {'item_id': 'game-1', 'name': '灵感小火花', 'category': '游戏道具', 'points_cost': 90, 'description': '在挑战页获得额外灵感提示。', 'image_key': 'game-1', 'stock': 999},
]

SEEDED_STICKERS = [
    {'sticker_id': 'sticker-rice', 'label': '稻穗', 'color': '#72c58d', 'asset_key': 'sheaf-of-rice', 'category': '乡村自然', 'sort_order': 1},
    {'sticker_id': 'sticker-sunflower', 'label': '向日葵', 'color': '#f4c542', 'asset_key': 'sunflower', 'category': '花草', 'sort_order': 2},
    {'sticker_id': 'sticker-house', 'label': '小木屋', 'color': '#f0b35e', 'asset_key': 'house', 'category': '乡村建筑', 'sort_order': 3},
    {'sticker_id': 'sticker-tractor', 'label': '拖拉机', 'color': '#62a8c9', 'asset_key': 'tractor', 'category': '农耕工具', 'sort_order': 4},
    {'sticker_id': 'sticker-tree', 'label': '小树', 'color': '#70be7f', 'asset_key': 'tree', 'category': '乡村自然', 'sort_order': 5},
    {'sticker_id': 'sticker-rabbit', 'label': '小兔子', 'color': '#f4a6c2', 'asset_key': 'rabbit', 'category': '动物', 'sort_order': 6},
    {'sticker_id': 'sticker-chick', 'label': '小鸡', 'color': '#ffd45e', 'asset_key': 'chick', 'category': '动物', 'sort_order': 7},
    {'sticker_id': 'sticker-apple', 'label': '苹果', 'color': '#ff7b7b', 'asset_key': 'apple', 'category': '果蔬', 'sort_order': 8},
    {'sticker_id': 'sticker-star', 'label': '星星', 'color': '#ffc75a', 'asset_key': 'star', 'category': '天空装饰', 'sort_order': 9},
    {'sticker_id': 'sticker-moon', 'label': '月亮', 'color': '#ffd870', 'asset_key': 'moon', 'category': '天空装饰', 'sort_order': 10},
    {'sticker_id': 'sticker-flower', 'label': '小花', 'color': '#ff9fc9', 'asset_key': 'flower', 'category': '花草', 'sort_order': 11},
    {'sticker_id': 'sticker-fish', 'label': '小鱼', 'color': '#66d3ea', 'asset_key': 'fish', 'category': '动物', 'sort_order': 12},
    {'sticker_id': 'sticker-corn', 'label': '玉米', 'color': '#ffdd65', 'asset_key': 'corn', 'category': '果蔬', 'sort_order': 13},
    {'sticker_id': 'sticker-carrot', 'label': '胡萝卜', 'color': '#ff9858', 'asset_key': 'carrot', 'category': '果蔬', 'sort_order': 14},
    {'sticker_id': 'sticker-sun', 'label': '太阳', 'color': '#ffc94f', 'asset_key': 'sun', 'category': '天空装饰', 'sort_order': 15},
    {'sticker_id': 'sticker-cloud', 'label': '云朵', 'color': '#c5dcff', 'asset_key': 'cloud', 'category': '天空装饰', 'sort_order': 16},
    {'sticker_id': 'sticker-butterfly', 'label': '蝴蝶', 'color': '#d89cf5', 'asset_key': 'butterfly', 'category': '动物', 'sort_order': 17},
    {'sticker_id': 'sticker-mushroom', 'label': '蘑菇', 'color': '#ff8e8e', 'asset_key': 'mushroom', 'category': '花草', 'sort_order': 18},
    {'sticker_id': 'sticker-strawberry', 'label': '草莓', 'color': '#ff6c86', 'asset_key': 'strawberry', 'category': '果蔬', 'sort_order': 19},
    {'sticker_id': 'sticker-duck', 'label': '小鸭子', 'color': '#ffd864', 'asset_key': 'duck', 'category': '动物', 'sort_order': 20},
    {'sticker_id': 'sticker-pig', 'label': '小猪', 'color': '#ffb7c9', 'asset_key': 'pig', 'category': '动物', 'sort_order': 21},
    {'sticker_id': 'sticker-rainbow', 'label': '彩虹', 'color': '#ff9e70', 'asset_key': 'rainbow-sticker', 'category': '天空装饰', 'sort_order': 22},
    {'sticker_id': 'sticker-balloon', 'label': '气球', 'color': '#ff94b7', 'asset_key': 'balloon', 'category': '天空装饰', 'sort_order': 23},
    {'sticker_id': 'sticker-kite', 'label': '风筝', 'color': '#8fd0ff', 'asset_key': 'kite', 'category': '天空装饰', 'sort_order': 24},
    {'sticker_id': 'sticker-bee', 'label': '小蜜蜂', 'color': '#ffd34e', 'asset_key': 'bee', 'category': '动物', 'sort_order': 25},
    {'sticker_id': 'sticker-leaf', 'label': '叶子', 'color': '#7cd59a', 'asset_key': 'leaf', 'category': '乡村自然', 'sort_order': 26},
]


def get_server_connection():
    ensure_db_credentials()
    return pymysql.connect(
        host=settings.db_host,
        port=settings.db_port,
        user=settings.db_user,
        password=settings.db_password,
        charset='utf8mb4',
        autocommit=True,
        cursorclass=pymysql.cursors.DictCursor,
    )


def get_db_connection():
    ensure_db_credentials()
    return pymysql.connect(
        host=settings.db_host,
        port=settings.db_port,
        user=settings.db_user,
        password=settings.db_password,
        database=settings.db_name,
        charset='utf8mb4',
        autocommit=True,
        cursorclass=pymysql.cursors.DictCursor,
    )


def hash_password(password: str, salt: Optional[str] = None) -> str:
    final_salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), final_salt.encode('utf-8'), 480000)
    return f'pbkdf2_sha256${final_salt}${digest.hex()}'


def verify_password(password: str, password_hash: str) -> bool:
    try:
        _, salt, _ = password_hash.split('$', 2)
    except ValueError:
        return False
    return hash_password(password, salt) == password_hash


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode('utf-8')).hexdigest()


def create_session(user_id: int) -> str:
    raw_token = secrets.token_urlsafe(32)
    token_hash = hash_token(raw_token)
    expires_at = datetime.utcnow() + timedelta(days=settings.session_days)
    with get_db_connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute('DELETE FROM user_sessions WHERE expires_at < UTC_TIMESTAMP()')
            cursor.execute(
                'INSERT INTO user_sessions (user_id, token_hash, expires_at) VALUES (%s, %s, %s)',
                (user_id, token_hash, expires_at),
            )
    return raw_token


def get_user_by_token(token: str):
    if not token:
        return None
    with get_db_connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                """
                SELECT u.id, u.username, u.display_name, u.role, u.region, u.age_group, u.points
                FROM user_sessions s
                JOIN users u ON u.id = s.user_id
                WHERE s.token_hash = %s AND s.expires_at > UTC_TIMESTAMP()
                LIMIT 1
                """,
                (hash_token(token),),
            )
            return cursor.fetchone()


def get_token_from_header(authorization: str = Header(default='')):
    if not authorization.startswith('Bearer '):
        return ''
    return authorization.replace('Bearer ', '', 1).strip()


def require_auth(token: str = Depends(get_token_from_header)):
    user = get_user_by_token(token)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='登录已失效，请重新登录')
    return user


def initialize_database():
    with get_server_connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(f'CREATE DATABASE IF NOT EXISTS `{settings.db_name}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci')

    with get_db_connection() as connection:
        with connection.cursor() as cursor:
            for statement in CREATE_TABLES_SQL:
                cursor.execute(statement)

            cursor.execute('SELECT COUNT(*) AS count FROM users')
            if cursor.fetchone()['count'] == 0:
                for user in SEEDED_USERS:
                    cursor.execute(
                        """
                        INSERT INTO users (username, display_name, password_hash, role, region, age_group, points)
                        VALUES (%s, %s, %s, %s, %s, %s, %s)
                        """,
                        (
                            user['username'],
                            user['display_name'],
                            hash_password(user['password']),
                            user['role'],
                            user['region'],
                            user['age_group'],
                            user['points'],
                        ),
                    )

            cursor.execute('SELECT COUNT(*) AS count FROM lobbies')
            if cursor.fetchone()['count'] == 0:
                for lobby in SEEDED_LOBBIES:
                    cursor.execute(
                        """
                        INSERT INTO lobbies
                        (room_code, title, description, schedule_label, age_group, category, region, keyword_text, joined_count, capacity, progress, is_featured, cover_key)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                        """,
                        (
                            lobby['room_code'],
                            lobby['title'],
                            lobby['description'],
                            lobby['schedule_label'],
                            lobby['age_group'],
                            lobby['category'],
                            lobby['region'],
                            lobby['keyword_text'],
                            lobby['joined_count'],
                            lobby['capacity'],
                            lobby['progress'],
                            lobby['is_featured'],
                            lobby['cover_key'],
                        ),
                    )

            cursor.execute('SELECT COUNT(*) AS count FROM challenges')
            if cursor.fetchone()['count'] == 0:
                for challenge in SEEDED_CHALLENGES:
                    cursor.execute(
                        """
                        INSERT INTO challenges (room_code, title, description, materials_json, reward_points, cover_key, active_date)
                        VALUES (%s, %s, %s, %s, %s, %s, %s)
                        """,
                        (
                            challenge['room_code'],
                            challenge['title'],
                            challenge['description'],
                            challenge['materials_json'],
                            challenge['reward_points'],
                            challenge['cover_key'],
                            challenge['active_date'],
                        ),
                    )

            cursor.execute('SELECT COUNT(*) AS count FROM shop_items')
            if cursor.fetchone()['count'] == 0:
                for item in SEEDED_SHOP_ITEMS:
                    cursor.execute(
                        """
                        INSERT INTO shop_items (item_id, name, category, points_cost, description, image_key, stock)
                        VALUES (%s, %s, %s, %s, %s, %s, %s)
                        """,
                        (
                            item['item_id'],
                            item['name'],
                            item['category'],
                            item['points_cost'],
                            item['description'],
                            item['image_key'],
                            item['stock'],
                        ),
                    )

            for sticker in SEEDED_STICKERS:
                cursor.execute(
                    """
                    INSERT INTO stickers (sticker_id, label, color, asset_key, category, sort_order, enabled)
                    VALUES (%s, %s, %s, %s, %s, %s, 1)
                    ON DUPLICATE KEY UPDATE
                        label = VALUES(label),
                        color = VALUES(color),
                        asset_key = VALUES(asset_key),
                        category = VALUES(category),
                        sort_order = VALUES(sort_order),
                        enabled = 1
                    """,
                    (
                        sticker['sticker_id'],
                        sticker['label'],
                        sticker['color'],
                        sticker['asset_key'],
                        sticker['category'],
                        sticker['sort_order'],
                    ),
                )


@app.on_event('startup')
async def on_startup():
    initialize_database()


@app.get('/api/health')
async def get_health():
    return {'ok': True, 'database': settings.db_name}


@app.post('/api/auth/register')
async def register(payload: RegisterPayload):
    with get_db_connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute('SELECT id FROM users WHERE username = %s LIMIT 1', (payload.username,))
            if cursor.fetchone():
                raise HTTPException(status_code=400, detail='用户名已存在')
            cursor.execute(
                """
                INSERT INTO users (username, display_name, password_hash, role, region, age_group, points)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    payload.username,
                    payload.display_name,
                    hash_password(payload.password),
                    payload.role,
                    payload.region,
                    payload.age_group,
                    160,
                ),
            )
            user_id = cursor.lastrowid
    token = create_session(user_id)
    user = get_user_by_token(token)
    return {'token': token, 'user': user}


@app.post('/api/auth/login')
async def login(payload: LoginPayload):
    with get_db_connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute('SELECT * FROM users WHERE username = %s LIMIT 1', (payload.username,))
            user = cursor.fetchone()
    if not user or not verify_password(payload.password, user['password_hash']):
        raise HTTPException(status_code=401, detail='用户名或密码错误')
    token = create_session(user['id'])
    return {'token': token, 'user': get_user_by_token(token)}


@app.get('/api/auth/me')
async def auth_me(current_user=Depends(require_auth)):
    return current_user


@app.get('/api/users/me/points')
async def get_my_points(current_user=Depends(require_auth)):
    return {'points': current_user['points']}


@app.get('/api/home/summary')
async def get_home_summary():
    with get_db_connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                """
                SELECT room_code AS id, title, schedule_label AS schedule, age_group AS ageGroup,
                       progress, joined_count AS joined, capacity, cover_key AS coverKey
                FROM lobbies
                WHERE is_featured = 1
                ORDER BY created_at ASC
                LIMIT 3
                """
            )
            featured_lobbies = cursor.fetchall()
            cursor.execute('SELECT COUNT(*) AS total_users FROM users')
            total_users = cursor.fetchone()['total_users']
            cursor.execute('SELECT COUNT(*) AS total_lobbies FROM lobbies')
            total_lobbies = cursor.fetchone()['total_lobbies']
    return {
        'featuredLobbies': featured_lobbies,
        'stats': {
            'totalUsers': total_users,
            'totalLobbies': total_lobbies,
            'supportRegions': 12,
            'teacherCourses': 24,
        },
        'serviceHighlights': [
            '跨地区实时协同合画',
            '乡村特色素材与贴纸库',
            '每日一画与积分激励',
            '教师赋能与公益支持',
        ],
    }


@app.get('/api/lobbies')
async def get_lobbies(
    date: str = Query(default=''),
    age_group: str = Query(default=''),
    category: str = Query(default=''),
    keyword: str = Query(default=''),
):
    clauses = ['1=1']
    values = []

    if date:
        clauses.append('schedule_label LIKE %s')
        values.append(f'%{date}%')
    if age_group:
        clauses.append('age_group = %s')
        values.append(age_group)
    if category:
        clauses.append('category = %s')
        values.append(category)
    if keyword:
        clauses.append('(keyword_text LIKE %s OR title LIKE %s OR description LIKE %s)')
        values.extend([f'%{keyword}%', f'%{keyword}%', f'%{keyword}%'])

    sql = f"""
        SELECT room_code AS id, title, description, schedule_label AS schedule,
               age_group AS ageGroup, category, region, joined_count AS joined,
               capacity, progress, keyword_text AS keyword, cover_key AS coverKey
        FROM lobbies
        WHERE {' AND '.join(clauses)}
        ORDER BY is_featured DESC, created_at ASC
    """
    with get_db_connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(sql, values)
            return cursor.fetchall()


@app.post('/api/lobbies')
async def create_lobby(payload: LobbyPayload, current_user=Depends(require_auth)):
    room_code = f"room-{secrets.token_hex(4)}"
    with get_db_connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                """
                INSERT INTO lobbies
                (room_code, title, description, schedule_label, age_group, category, region, keyword_text, joined_count, capacity, progress, is_featured, cover_key, created_by)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    room_code,
                    payload.title,
                    payload.description,
                    payload.schedule_label,
                    payload.age_group,
                    payload.category,
                    payload.region,
                    payload.keyword,
                    1,
                    payload.capacity,
                    8,
                    0,
                    payload.cover_key,
                    current_user['id'],
                ),
            )
    return {'roomId': room_code}


@app.get('/api/challenges/today')
async def get_today_challenge():
    with get_db_connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                """
                SELECT room_code AS roomId, title, description, materials_json, reward_points AS rewardPoints, cover_key AS coverKey
                FROM challenges
                WHERE active_date = %s
                ORDER BY id DESC
                LIMIT 1
                """,
                (date.today(),),
            )
            challenge = cursor.fetchone()
            if not challenge:
                return {
                    'roomId': 'daily-challenge-room',
                    'title': '画自家菜园',
                    'description': '今天尝试画出你家附近最熟悉的乡村景色吧。',
                    'materials': ['乡村素材', '动物贴纸'],
                    'rewardPoints': 30,
                    'coverKey': 'challenge-garden',
                }
    challenge['materials'] = json.loads(challenge.pop('materials_json'))
    return challenge


@app.get('/api/shop/items')
async def get_shop_items(category: str = Query(default='')):
    values = []
    clause = ''
    if category:
        clause = 'WHERE category = %s'
        values.append(category)
    with get_db_connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                f"""
                SELECT item_id AS id, name, category, points_cost AS points, description, image_key AS imageKey, stock
                FROM shop_items
                {clause}
                ORDER BY created_at ASC
                """,
                values,
            )
            return cursor.fetchall()


@app.post('/api/shop/redeem')
async def redeem_shop_item(payload: RedeemPayload, current_user=Depends(require_auth)):
    with get_db_connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute('SELECT * FROM users WHERE id = %s LIMIT 1', (current_user['id'],))
            fresh_user = cursor.fetchone()
            cursor.execute('SELECT * FROM shop_items WHERE item_id = %s LIMIT 1', (payload.item_id,))
            item = cursor.fetchone()
            if not item:
                raise HTTPException(status_code=404, detail='商品不存在')
            if item['stock'] <= 0:
                raise HTTPException(status_code=400, detail='商品库存不足')
            if fresh_user['points'] < item['points_cost']:
                raise HTTPException(status_code=400, detail='积分不足')

            cursor.execute('UPDATE users SET points = points - %s WHERE id = %s', (item['points_cost'], current_user['id']))
            cursor.execute('UPDATE shop_items SET stock = stock - 1 WHERE item_id = %s', (payload.item_id,))
            cursor.execute(
                'INSERT INTO point_redemptions (user_id, item_id, points_cost) VALUES (%s, %s, %s)',
                (current_user['id'], payload.item_id, item['points_cost']),
            )
            cursor.execute('SELECT points FROM users WHERE id = %s', (current_user['id'],))
            updated_points = cursor.fetchone()['points']
    return {'success': True, 'points': updated_points}


@app.get('/api/stickers')
async def get_stickers():
    with get_db_connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                """
                SELECT sticker_id AS id, label, color, asset_key AS asset, category
                FROM stickers
                WHERE enabled = 1
                ORDER BY sort_order ASC
                """
            )
            return cursor.fetchall()


@app.get('/api/ai/assistant/config')
async def get_ai_assistant_config():
    return {
        'enabled': False,
        'placeholder': 'AI 小助手接口已预留，可接入语音、方言和创作建议能力。',
    }


@app.post('/api/ai/assistant/message')
async def post_ai_assistant_message(payload: AssistantPayload, current_user=Depends(require_auth)):
    return {
        'reply': f"AI 小助手占位回复：{current_user['display_name']}，我收到了“{payload.message}”，后续可以接入真实模型。"
    }


async def broadcast_presence(room_id: str):
    members = list(connections_by_room[room_id].values())
    message = json.dumps(
        {
            'type': 'presence',
            'payload': {
                'count': len(members),
                'members': [member['display_name'] for member in members],
            },
        },
        ensure_ascii=False,
    )
    stale = []
    for socket in connections_by_room[room_id]:
        try:
            await socket.send_text(message)
        except Exception:
            stale.append(socket)
    for socket in stale:
        connections_by_room[room_id].pop(socket, None)


async def broadcast_to_room(room_id: str, message_text: str, sender: Optional[WebSocket] = None):
    stale = []
    for socket in connections_by_room[room_id]:
        if sender is not None and socket is sender:
            continue
        try:
            await socket.send_text(message_text)
        except Exception:
            stale.append(socket)
    for socket in stale:
        connections_by_room[room_id].pop(socket, None)


@app.websocket('/ws/draw/{room_id}')
async def websocket_draw(websocket: WebSocket, room_id: str):
    token = websocket.query_params.get('token', '')
    current_user = get_user_by_token(token)
    if not current_user:
        await websocket.close(code=4401)
        return

    await websocket.accept()
    connections_by_room[room_id][websocket] = current_user
    await websocket.send_text(build_state_sync_message(room_id))
    await broadcast_presence(room_id)
    await broadcast_to_room(
        room_id,
        json.dumps(
            {
                'type': 'chat',
                'payload': {
                    'id': f'system-join-{current_user["id"]}-{int(datetime.utcnow().timestamp())}',
                    'sender': '系统',
                    'text': f'{current_user["display_name"]} 加入了画室。',
                },
            },
            ensure_ascii=False,
        ),
    )

    try:
        while True:
            raw_message = await websocket.receive_text()
            payload = json.loads(raw_message)
            message_type = payload.get('type')

            if message_type == 'draw':
                segment = payload.get('payload')
                if segment:
                    append_room_segments(room_id, [segment])
                await broadcast_to_room(room_id, json.dumps(payload, ensure_ascii=False), websocket)
                continue

            if message_type == 'draw_batch':
                segments = payload.get('payload', {}).get('segments', [])
                if segments:
                    append_room_segments(room_id, segments)
                await broadcast_to_room(room_id, json.dumps(payload, ensure_ascii=False), websocket)
                continue

            if message_type == 'clear':
                reset_room_state(room_id)
                await broadcast_to_room(room_id, json.dumps(payload, ensure_ascii=False), websocket)
                continue

            if message_type == 'sticker':
                sticker_payload = payload.get('payload', {})
                upsert_room_sticker(room_id, sticker_payload)
                await broadcast_to_room(room_id, json.dumps(payload, ensure_ascii=False), websocket)
                continue

            if message_type == 'sticker_update':
                sticker_payload = payload.get('payload', {})
                upsert_room_sticker(room_id, sticker_payload)
                await broadcast_to_room(room_id, json.dumps(payload, ensure_ascii=False), websocket)
                continue

            if message_type == 'sticker_remove':
                sticker_id = str(payload.get('payload', {}).get('instanceId', '')).strip()
                if sticker_id:
                    remove_room_sticker(room_id, sticker_id)
                await broadcast_to_room(room_id, json.dumps(payload, ensure_ascii=False), websocket)
                continue

            if message_type == 'chat':
                content = str(payload.get('payload', {}).get('text', '')).strip()
                if not content:
                    continue
                message_payload = {
                    'type': 'chat',
                    'payload': {
                        'id': f'msg-{current_user["id"]}-{int(datetime.utcnow().timestamp() * 1000)}',
                        'sender': current_user['display_name'],
                        'text': content,
                    },
                }
                with get_db_connection() as connection:
                    with connection.cursor() as cursor:
                        cursor.execute(
                            'INSERT INTO chat_messages (room_code, user_id, content) VALUES (%s, %s, %s)',
                            (room_id, current_user['id'], content),
                        )
                await broadcast_to_room(room_id, json.dumps(message_payload, ensure_ascii=False), websocket)
    except WebSocketDisconnect:
        pass
    finally:
        connections_by_room[room_id].pop(websocket, None)
        if not connections_by_room[room_id]:
            connections_by_room.pop(room_id, None)
        else:
            await broadcast_presence(room_id)
            await broadcast_to_room(
                room_id,
                json.dumps(
                    {
                        'type': 'chat',
                        'payload': {
                            'id': f'system-leave-{current_user["id"]}-{int(datetime.utcnow().timestamp())}',
                            'sender': '系统',
                            'text': f'{current_user["display_name"]} 离开了画室。',
                        },
                    },
                    ensure_ascii=False,
                ),
            )


if __name__ == '__main__':
    import uvicorn

    uvicorn.run(app, host=settings.app_host, port=settings.app_port, reload=settings.app_reload)
