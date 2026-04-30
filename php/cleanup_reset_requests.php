<?php
include 'config.php';
header('Content-Type: application/json');

if (!isset($_SESSION['user_id'])) {
    echo json_encode(['success' => false, 'message' => 'Not logged in']);
    exit;
}

$advisor_id = $_SESSION['user_id'];

// Verify this user is an advisor
$advisor_check = "SELECT id FROM advisors WHERE id = ?";
$stmt = $conn->prepare($advisor_check);
$stmt->bind_param("i", $advisor_id);
$stmt->execute();
$is_advisor = $stmt->get_result()->num_rows > 0;

if (!$is_advisor) {
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

// Delete requests that are NOT pending
// Keep: pending, approved (if it has a code but not used yet)
// Remove: expired, used, denied
$delete_query = "DELETE FROM password_reset_requests 
                 WHERE status IN ('expired', 'used', 'denied')";
$stmt = $conn->prepare($delete_query);
$stmt->execute();
$deleted_count = $stmt->affected_rows;

// Log the cleanup
error_log("Advisor $advisor_id cleaned up $deleted_count expired/used/denied reset requests");

echo json_encode([
    'success' => true, 
    'message' => "Cleaned up $deleted_count old reset requests. Pending requests kept.",
    'deleted_count' => $deleted_count
]);
?>