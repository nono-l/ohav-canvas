<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

$dsn = 'sqlite:' . __DIR__ . '/../templates.db';

try {
    $pdo = new PDO($dsn);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->exec("PRAGMA foreign_keys = ON;");

    // テーブル作成（基本構造）
    $pdo->exec("CREATE TABLE IF NOT EXISTS templates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        creator_name TEXT DEFAULT '匿名',
        background_url TEXT NOT NULL,
        overlay_url TEXT NOT NULL,
        overlay_x REAL DEFAULT 200,
        overlay_y REAL DEFAULT 350,
        overlay_scale REAL DEFAULT 1.0,
        overlay_rotation REAL DEFAULT 0.0,
        overlay_opacity REAL DEFAULT 1.0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )");

    // カラムを安全に追加（SQLite対応版）
    $columns = [
        'name'              => 'TEXT',
        'creator_name'      => "TEXT DEFAULT '匿名'",
        'background_url'    => 'TEXT NOT NULL',
        'overlay_url'       => 'TEXT NOT NULL',
        'overlay_x'         => 'REAL DEFAULT 200',
        'overlay_y'         => 'REAL DEFAULT 350',
        'overlay_scale'     => 'REAL DEFAULT 1.0',
        'overlay_rotation'  => 'REAL DEFAULT 0.0',
        'overlay_opacity'   => 'REAL DEFAULT 1.0'
    ];

    foreach ($columns as $col => $type) {
        $check = $pdo->query("PRAGMA table_info(templates)")->fetchAll(PDO::FETCH_ASSOC);
        $exists = false;
        foreach ($check as $c) {
            if ($c['name'] === $col) {
                $exists = true;
                break;
            }
        }
        if (!$exists) {
            $pdo->exec("ALTER TABLE templates ADD COLUMN $col $type");
        }
    }

} catch (PDOException $e) {
    echo json_encode(['success' => false, 'message' => 'DB接続エラー: ' . $e->getMessage()]);
    exit;
}
?>