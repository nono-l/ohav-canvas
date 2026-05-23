<?php
// save_template.php
require_once 'db.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {

    $name         = $_POST['name'] ?? '無題テンプレート';
    $creator_name = $_POST['creator_name'] ?? '匿名';
    $x            = $_POST['x'] ?? 200;
    $y            = $_POST['y'] ?? 350;
    $scale        = $_POST['scale'] ?? 1;
    $rotation     = $_POST['rotation'] ?? 0;
    $opacity      = $_POST['opacity'] ?? 1;

    // ファイルアップロードチェック
    if (!isset($_FILES['background']) || !isset($_FILES['overlay'])) {
        echo json_encode(['success' => false, 'message' => '背景画像とオーバーレイ画像は必須です']);
        exit;
    }

    $uploadDir = '../uploads/';
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0755, true);
    }

    // ファイル保存
    $bgName = 'bg_' . time() . '_' . basename($_FILES['background']['name']);
    $ovName = 'ov_' . time() . '_' . basename($_FILES['overlay']['name']);

    if (!move_uploaded_file($_FILES['background']['tmp_name'], $uploadDir . $bgName) ||
        !move_uploaded_file($_FILES['overlay']['tmp_name'], $uploadDir . $ovName)) {
        echo json_encode(['success' => false, 'message' => 'ファイル保存に失敗しました']);
        exit;
    }

    try {
        $stmt = $pdo->prepare("INSERT INTO templates 
            (name, creator_name, background_url, overlay_url, overlay_x, overlay_y, overlay_scale, overlay_rotation, overlay_opacity) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");

        $stmt->execute([
            $name,
            $creator_name,
            '/uploads/' . $bgName,
            '/uploads/' . $ovName,
            $x, $y, $scale, $rotation, $opacity
        ]);

        $id = $pdo->lastInsertId();

        echo json_encode([
            'success' => true,
            'id' => $id,
            'message' => 'テンプレートを保存しました！'
        ]);

    } catch (Exception $e) {
        echo json_encode(['success' => false, 'message' => 'DB保存失敗: ' . $e->getMessage()]);
    }

} else {
    echo json_encode(['success' => false, 'message' => 'POSTメソッドのみ対応しています']);
}
?>