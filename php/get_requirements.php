<?php
include 'config.php';
header('Content-Type: application/json');

if (!isset($_SESSION['user_id'])) {
    echo json_encode(['success' => false, 'message' => 'Not logged in']);
    exit;
}

$user_id = $_SESSION['user_id'];

$query = "SELECT requirement_type, file_name, file_path, status, uploaded_at, comments 
          FROM requirements 
          WHERE user_id = ?";
$stmt = $conn->prepare($query);
$stmt->bind_param("i", $user_id);
$stmt->execute();
$result = $stmt->get_result();

$requirements = [];
while ($row = $result->fetch_assoc()) {
    $requirements[$row['requirement_type']] = [
        'file_name' => $row['file_name'],
        'file_path' => '/' . $row['file_path'],
        'status' => $row['status'],
        'uploaded_at' => $row['uploaded_at'],
        'comments' => $row['comments']
    ];
}

echo json_encode(['success' => true, 'requirements' => $requirements]);
?>