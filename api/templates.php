<?php
// templates.php
require_once 'db.php';

try {
    $stmt = $pdo->query("SELECT 
        id, 
        name, 
        creator_name, 
        background_url, 
        overlay_url, 
        overlay_x, 
        overlay_y, 
        overlay_scale, 
        overlay_rotation, 
        overlay_opacity,
        created_at
    FROM templates 
    ORDER BY created_at DESC");

    $templates = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode($templates);

} catch (PDOException $e) {
    echo json_encode([
        'success' => false,
        'message' => 'テンプレート取得エラー: ' . $e->getMessage()
    ]);
}
?>