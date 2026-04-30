<?php
include 'config.php';
header('Content-Type: application/json');

if (!isset($_SESSION['user_id'])) {
    echo json_encode(['success' => false, 'message' => 'Not logged in']);
    exit;
}

$advisor_id = $_SESSION['user_id'];
$student_id = isset($_GET['student_id']) ? intval($_GET['student_id']) : 0;

if (!$student_id) {
    echo json_encode(['success' => false, 'message' => 'Student ID required']);
    exit;
}

// Get advisor name
$advisor_query = "SELECT full_name FROM advisors WHERE id = ?";
$stmt = $conn->prepare($advisor_query);
$stmt->bind_param("i", $advisor_id);
$stmt->execute();
$advisor_result = $stmt->get_result();
$advisor = $advisor_result->fetch_assoc();

if (!$advisor) {
    echo json_encode(['success' => false, 'message' => 'Advisor not found']);
    exit;
}

// Verify student belongs to this advisor
$verify_query = "SELECT id, full_name, school, position FROM users WHERE id = ? AND advisor = ?";
$stmt = $conn->prepare($verify_query);
$stmt->bind_param("is", $student_id, $advisor['full_name']);
$stmt->execute();
$student = $stmt->get_result()->fetch_assoc();

if (!$student) {
    echo json_encode(['success' => false, 'message' => 'Unauthorized or student not found']);
    exit;
}

// Get student's requirements
$query = "SELECT requirement_type, file_name, file_path, status, uploaded_at, comments 
          FROM requirements 
          WHERE user_id = ?";
$stmt = $conn->prepare($query);
$stmt->bind_param("i", $student_id);
$stmt->execute();
$result = $stmt->get_result();

$requirements = [];
while ($row = $result->fetch_assoc()) {
    $requirements[$row['requirement_type']] = [
        'file_name' => $row['file_name'],
        'file_path' => '/TESDA-ATTENDANCE/' . $row['file_path'],
        'status' => $row['status'],
        'uploaded_at' => $row['uploaded_at'],
        'comments' => $row['comments'] ?? ''
    ];
}

echo json_encode([
    'success' => true,
    'student_name' => $student['full_name'],
    'student_school' => $student['school'],
    'student_position' => $student['position'],
    'requirements' => $requirements
]);
?>