<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function respond(int $status, array $body): void
{
    http_response_code($status);
    echo json_encode($body);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    respond(405, ['error' => 'Only POST requests are accepted.']);
}

$contentType = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0]));
if ($contentType !== 'application/json') {
    respond(415, ['error' => 'Content-Type must be application/json.']);
}

$maximumRequestBytes = 1048576;
if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > $maximumRequestBytes) {
    respond(413, ['error' => 'The results payload is too large.']);
}

$requestBody = file_get_contents('php://input');
if ($requestBody === false || strlen($requestBody) > $maximumRequestBytes) {
    respond(413, ['error' => 'The results payload is too large.']);
}

$payload = json_decode($requestBody, true, 64);
if (json_last_error() !== JSON_ERROR_NONE || !is_array($payload)) {
    respond(400, ['error' => 'The results payload is not valid JSON.']);
}

$requiredArrays = [
    'playerCollectedTargets',
    'playerTargetsByTrial',
    'opponentTargetsByTrial',
    'opponentChosenTargetByTrial'
];
foreach ($requiredArrays as $key) {
    if (!isset($payload[$key]) || !is_array($payload[$key])) {
        respond(400, ['error' => 'The results payload is missing required experiment data.']);
    }
}

if (($payload['schemaVersion'] ?? null) !== 1 ||
    !isset($payload['submissionId']) ||
    !is_string($payload['submissionId']) ||
    !preg_match('/\A[a-f0-9]{32}\z/', $payload['submissionId'])) {
    respond(400, ['error' => 'The results payload has an invalid schema or submission ID.']);
}

$configuredDirectory = getenv('EXPERIMENT_DATA_DIR');
$dataDirectory = $configuredDirectory !== false && $configuredDirectory !== ''
    ? $configuredDirectory
    : dirname(__DIR__) . DIRECTORY_SEPARATOR . 'psy555-experiment-data';

if (!is_dir($dataDirectory) && !mkdir($dataDirectory, 0700, true) && !is_dir($dataDirectory)) {
    respond(500, ['error' => 'The server could not create the experiment data directory.']);
}

if (!is_writable($dataDirectory)) {
    respond(500, ['error' => 'The experiment data directory is not writable by the server.']);
}

$record = [
    'submissionId' => $payload['submissionId'],
    'receivedAt' => gmdate('c'),
    'data' => $payload
];
$encodedRecord = json_encode($record, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
if ($encodedRecord === false) {
    respond(400, ['error' => 'The results could not be encoded for storage.']);
}

$recordPath = $dataDirectory . DIRECTORY_SEPARATOR . $payload['submissionId'] . '.json';
$recordHandle = @fopen($recordPath, 'x');
if ($recordHandle === false) {
    if (is_file($recordPath)) {
        respond(200, ['saved' => true, 'submissionId' => $payload['submissionId']]);
    }
    respond(500, ['error' => 'The server could not save the experiment results.']);
}
$recordContents = $encodedRecord . PHP_EOL;
$bytesWritten = fwrite($recordHandle, $recordContents);
fclose($recordHandle);
if ($bytesWritten !== strlen($recordContents)) {
    @unlink($recordPath);
    respond(500, ['error' => 'The server could not save the experiment results.']);
}
@chmod($recordPath, 0600);

respond(201, ['saved' => true, 'submissionId' => $payload['submissionId']]);