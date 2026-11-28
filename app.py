from flask import Flask, render_template, jsonify, request
import json
import sqlite3
from pathlib import Path

app = Flask(__name__)

DB_PATH = Path(__file__).parent / 'data' / 'questions.db'
DB_PATH.parent.mkdir(parents=True, exist_ok=True)

# Load site configuration
CONFIG_PATH = Path(__file__).parent / 'config.json'
if CONFIG_PATH.exists():
    with open(CONFIG_PATH, 'r', encoding='utf-8') as f:
        SITE_CONFIG = json.load(f)
else:
    SITE_CONFIG = {
        'site_title': 'Quiz App',
        'site_description': 'Interactive quiz application'
    }

def init_db():
    """Initialize SQLite database with questions"""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS questions (
            id INTEGER PRIMARY KEY,
            topic TEXT NOT NULL,
            question TEXT NOT NULL,
            options TEXT NOT NULL,
            answer TEXT NOT NULL,
            explanation TEXT
        )
    ''')
    
    questions_file = Path(__file__).parent / 'questions.json'
    if questions_file.exists():
        with open(questions_file, 'r', encoding='utf-8') as f:
            questions = json.load(f)
        
        cursor.execute('DELETE FROM questions')
        for q in questions:
            cursor.execute('''
                INSERT OR REPLACE INTO questions (id, topic, question, options, answer, explanation)
                VALUES (?, ?, ?, ?, ?, ?)
            ''', (
                q['id'],
                q['topic'],
                q['question'],
                json.dumps(q['options']),
                q['answer'],
                q['explanation']
            ))
    
    conn.commit()
    conn.close()

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

@app.route('/')
def index():
    return render_template('index.html', config=SITE_CONFIG)

@app.route('/api/questions')
def get_questions():
    topic = request.args.get('topic')
    conn = get_db()
    cursor = conn.cursor()
    
    if topic:
        cursor.execute('SELECT * FROM questions WHERE topic = ?', (topic,))
    else:
        cursor.execute('SELECT * FROM questions')
    
    questions = []
    for row in cursor.fetchall():
        questions.append({
            'id': row['id'],
            'topic': row['topic'],
            'question': row['question'],
            'options': json.loads(row['options']),
            'answer': row['answer'],
            'explanation': row['explanation']
        })
    
    conn.close()
    return jsonify(questions)

@app.route('/api/topics')
def get_topics():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('SELECT DISTINCT topic FROM questions ORDER BY topic')
    topics = [row['topic'] for row in cursor.fetchall()]
    conn.close()
    return jsonify(topics)

@app.route('/api/stats')
def get_stats():
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute('SELECT COUNT(*) as total FROM questions')
    total = cursor.fetchone()['total']
    
    cursor.execute('SELECT topic, COUNT(*) as count FROM questions GROUP BY topic')
    by_topic = {row['topic']: row['count'] for row in cursor.fetchall()}
    
    conn.close()
    return jsonify({
        'total': total,
        'by_topic': by_topic
    })

if __name__ == '__main__':
    init_db()
    app.run(host='0.0.0.0', port=5000, debug=True)

# Initialize database on module load (so gunicorn triggers it)
init_db()
