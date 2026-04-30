<?php
header('Content-Type: application/json');
error_reporting(E_ALL);
ini_set('display_errors', 0);
ini_set('log_errors', 1);

require_once 'config.php';

$response = ['success' => false, 'message' => 'Unknown error'];

// Check session
if (!isset($_SESSION['user_id'])) {
    $response['message'] = 'Not logged in';
    echo json_encode($response);
    exit;
}

$user_id = $_SESSION['user_id'];

// Get POST data
$requirement_type = isset($_POST['type']) ? $_POST['type'] : '';

if (empty($requirement_type)) {
    $response['message'] = 'No requirement type provided';
    echo json_encode($response);
    exit;
}

$allowed_types = ['endorsement', 'moa', 'intent'];
if (!in_array($requirement_type, $allowed_types)) {
    $response['message'] = 'Invalid requirement type: ' . $requirement_type;
    echo json_encode($response);
    exit;
}

if (!isset($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
    $response['message'] = 'No file uploaded';
    echo json_encode($response);
    exit;
}

$file = $_FILES['file'];

// Create directories
$upload_dir = __DIR__ . '/../uploads/requirements/';
if (!file_exists($upload_dir)) {
    mkdir($upload_dir, 0777, true);
}

$user_dir = $upload_dir . $user_id . '/';
if (!file_exists($user_dir)) {
    mkdir($user_dir, 0777, true);
}

// Validate file size
$max_size = 5 * 1024 * 1024;
if ($file['size'] > $max_size) {
    $response['message'] = 'File too large. Max 5MB';
    echo json_encode($response);
    exit;
}

// Validate file type
$allowed_extensions = ['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png'];
$file_extension = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
if (!in_array($file_extension, $allowed_extensions)) {
    $response['message'] = 'Invalid file type';
    echo json_encode($response);
    exit;
}

$new_filename = $requirement_type . '_' . time() . '_' . uniqid() . '.' . $file_extension;
$file_path = $user_dir . $new_filename;
$db_path = 'uploads/requirements/' . $user_id . '/' . $new_filename;

if (move_uploaded_file($file['tmp_name'], $file_path)) {
    // Check if record exists
    $check = $conn->prepare("SELECT id FROM requirements WHERE user_id = ? AND requirement_type = ?");
    $check->bind_param("is", $user_id, $requirement_type);
    $check->execute();
    $check_result = $check->get_result();
    
    if ($check_result->num_rows > 0) {
        // UPDATE - 6 bind variables
        $stmt = $conn->prepare("UPDATE requirements SET file_name = ?, file_path = ?, file_size = ?, file_type = ?, status = 'pending', uploaded_at = NOW() WHERE user_id = ? AND requirement_type = ?");
        $stmt->bind_param("ssissi", $file['name'], $db_path, $file['size'], $file_extension, $user_id, $requirement_type);
    } else {
        // INSERT - 7 bind variables for 7 placeholders
        // Placeholders: (user_id, requirement_type, file_name, file_path, file_size, file_type, status)
        // Types: i, s, s, s, i, s, s
        $stmt = $conn->prepare("INSERT INTO requirements (user_id, requirement_type, file_name, file_path, file_size, file_type, status) VALUES (?, ?, ?, ?, ?, ?, ?)");
        $status = 'pending';
        $stmt->bind_param("issssis", $user_id, $requirement_type, $file['name'], $db_path, $file['size'], $file_extension, $status);
    }
    
    if ($stmt->execute()) {
        $response['success'] = true;
        $response['message'] = 'File uploaded successfully';
        $response['requirement_type'] = $requirement_type;
    } else {
        $response['message'] = 'Database error: ' . $stmt->error;
    }
    $stmt->close();
} else {
    $response['message'] = 'Failed to save file';
}

$check->close();
echo json_encode($response);
?>