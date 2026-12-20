<?php
date_default_timezone_set('UTC');
header('Content-Type: application/json; charset=utf-8');

$raw = file_get_contents('php://input');
$payload = json_decode($raw, true);

if (!is_array($payload) || empty($payload['submissionId'])) {
    http_response_code(400);
    echo json_encode([
        'status' => 'error',
        'error' => 'Invalid or missing experiment payload.'
    ]);
    exit;
}

$submissionId = preg_replace('/[^a-f0-9]/i', '', (string)$payload['submissionId']);
if ($submissionId === '') {
    http_response_code(400);
    echo json_encode([
        'status' => 'error',
        'error' => 'Invalid submissionId.'
    ]);
    exit;
}

$dir = __DIR__ . '/data/';
if (!is_dir($dir) && !mkdir($dir, 0755, true)) {
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'error' => 'Failed to create data directory.'
    ]);
    exit;
}

$timestamp = strtolower(date('d_M_Y_g_ia'));
$baseName = $timestamp . '_' . $submissionId;

// Save full structured JSON so nested trial/target data is never lost
$jsonFilename = $baseName . '.json';
$jsonPath = $dir . $jsonFilename;
if (file_put_contents($jsonPath, json_encode($payload, JSON_PRETTY_PRINT)) === false) {
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'error' => 'Failed to write results file.'
    ]);
    exit;
}

// Optional: also write a flat CSV of collected targets if present
$csvFilename = $baseName . '_collected.csv';
$collected = $payload['playerCollectedTargets'] ?? [];
if (is_array($collected) && count($collected) > 0) {
    $csvPath = $dir . $csvFilename;
    $file = fopen($csvPath, 'w');
    if ($file !== false) {
        $headers = array_merge(['submissionId', 'completedAt'], array_keys($collected[0]));
        fputcsv($file, $headers);
        foreach ($collected as $row) {
            if (is_array($row)) {
                $values = array_merge([$submissionId, $payload['completedAt'] ?? ''], array_values($row));
                fputcsv($file, $values);
            }
        }
        fclose($file);
    }
}

echo json_encode([
    'status' => 'success',
    'submissionId' => $submissionId,
    'file' => $jsonFilename
]);