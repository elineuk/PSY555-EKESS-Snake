"use strict";

//add event listeners
document.addEventListener('DOMContentLoaded', onStart);
document.addEventListener('keydown', handleMovement);

let experiment = document.getElementsByClassName("experiment")[0];

function onStart(){
    document.getElementById('retrySaveButton').addEventListener('click', saveExperimentResults);
    document.getElementById('participantFormLink').addEventListener('click', () => {
        participantFormOpened = true;
        document.getElementById('startGameButton').disabled = false;
    });
    //COMMENT OUT WHEN YOU STOP TESTING
    // loadGame();
}

function loadGame(){
    if (!participantFormOpened) return;

    let currentDisplay = getComputedStyle(experiment).display;

    if (currentDisplay === "none"){
        experiment.style.display = "flex";
        document.getElementById("startButton").style.display = "none"
    }
    else {
        experiment.style.display = "none";
    }


    //start movement, rest of the logic code is down below
    if (!trialInitialized) {
        collectedPlayerTargets = [];
        experimentTrialData = [];
        experimentSavePayload = null;
        document.getElementById('saveStatus').textContent = '';
        document.getElementById('retrySaveButton').style.display = 'none';
        initializeTrial();
        trialInitialized = true;
    }
    trialStartedAt = Date.now();
    gameStarted = true;
    console.log("GAME STARTED")
    draw();
    startLoop();

}

const root = document.documentElement;

const column = Number(getComputedStyle(root).getPropertyValue("--columns"));
const row = Number(getComputedStyle(root).getPropertyValue("--rows"));
const size = parseFloat(getComputedStyle(root).getPropertyValue("--sizeOfCells"));

//BUG FIX: how many columns the player's board has RIGHT NOW (doubles when the boards are combined).
//The wall check and the target spawning both use this.
let currentColumns = column;
let roomType = '2';


function changeRoomType(mode) {
    const previousOpponentOffset = getOpponentColumnOffset();
    roomType = mode;
    const opponentColumnShift = getOpponentColumnOffset() - previousOpponentOffset;
    if (opponentColumnShift !== 0) {
        opponent.forEach(position => position.x += opponentColumnShift);
        opponentTargets.forEach(target => target.x += opponentColumnShift);
    }

    if (mode === '1') {
        currentColumns = column * 2;

        document.querySelector(".experiment-board-left").style.borderRight = "none"
        document.querySelector(".experiment-board-left").style.gridTemplateColumns = `repeat(${column * 2}, ${size}px)`;

        document.querySelector(".experiment-board-left").style.gridTemplateRows = `repeat(${row}, ${size}px)`;
        document.querySelector(".experiment-board-right").style.borderLeft = "none"
        document.querySelector(".experiment-board-right").style.display = "none";

        document.getElementById("border1Button").style.display = "none";
        document.getElementById("border2Button").style.display = "block";

    }

    else {
        currentColumns = column;

        //if we were on the far half of the combined board, move the player and targets back inside the smaller board
        if (player[0].x > column) player[0].x = column;
        targets = targets.filter(target => target.x <= column &&
            !player.some(segment => segment.x === target.x && segment.y === target.y));

        document.querySelector(".experiment-display").style.display = "flex";

        document.querySelector(".experiment-board-left").style.border = "1px solid var(--lapis)";
        document.querySelector(".experiment-board-left").style.gridTemplateColumns = `repeat(${column}, ${size}px)`;
        document.querySelector(".experiment-board-left").style.gridTemplateRows = `repeat(${row}, ${size}px)`;

        document.querySelector(".experiment-board-right").style.display = "grid";
        document.querySelector(".experiment-board-right").style.border = "1px solid var(--terracotta)"
        document.querySelector(".experiment-board-right").style.gridTemplateColumns = `repeat(${column}, ${size}px)`;
        document.querySelector(".experiment-board-right").style.gridTemplateRows = `repeat(${row}, ${size}px)`;


        document.getElementById("border1Button").style.display = "block";
        document.getElementById("border2Button").style.display = "none";
    }

    if (gameStarted) startOpponentLoop();
    draw();
}

// =================================================================================================================
//GAME LOGIC
// =================================================================================================================

const board = document.getElementById("gameBoard");
const opponentBoard = document.querySelector(".experiment-board-right");
const startText = document.getElementById("startText")

//create player at initial position (bottom middle)
//MESS AROUND WITH THIS AS WE DON'T NEED AN ARRAY
let player = [{ x: column / 2 , y: row}];
let opponent = [{x: Math.ceil(column / 2), y: row}];

let trial = 1;
//MAX IS 15 BECAUSE IT BE TOO LONG
const trialCap = 10;

//CHANGE TO MAKE DISAPPEARING TARGETS - LOWER = FASTER
const targetFadeDuration = 6000;


const targetFadeStartedAt = new WeakMap();
const targetTrialRecords = new WeakMap();
const opponentTargetTrialRecords = new WeakMap();
const defaultTargetColor = "#e0b23c";

//Set target properties per trial; any remaining target slots are filled randomly.

//CHANGE THESE FOR TRIALS

//Set each trial's room type: "1" is combined and "2" is separated.

//==================================================================================================================
//THIS IS THE PLACE FOR HARDCODING EVERYTHING FOR THE EXPERIENCE

//2 seperated, 1 combined
const roomTypeByTrial = {
    1: "2",
    2: "2",
    3: "2",
    4: "2",
    5: "2",
    6: "2",
    7: "2",
    8: "2",
    9: "2",
    10: "2",
};
//THE DEFAULT TARGET COUNT
const targetCount = 2;
const targetCountByTrial = {
    1: {player: 2, opponent: 2},
    2: {player: 2, opponent: 2},
    3: {player: 2, opponent: 2},
    4: {player: 2, opponent: 2},
    5: {player: 7, opponent: 7},
    6: {player: 7, opponent: 7},
    7: {player: 7, opponent: 7},
    8: {player: 3, opponent: 2},
    9: {player: 2, opponent: 2},
    10: {player: 5, opponent: 5}
};

//EDIT THIS BASED OFF THE COUNTS ABOVE
//Y IS FROM THE BEGINNING SO 0 IS TOP 20 IS BOTTOM

const targetLocationsByTrial = {
    1: [
        {x: 7, y: 9, color: "black", disappearing: false},
        {x: 15, y: 9, color: "black", disappearing: false},
    ],

    2: [
        {x: 6, y: 13, color: "black", disappearing: false},
        {x: 18, y: 2, color: "gold", disappearing: false},
    ],

    3: [
        {x: 7, y: 5, color: "gold", disappearing: false},
        {x: 15, y: 5, color: "gold", disappearing: true},
    ],

    4: [
        {x: 7, y: 17, color: "gold", disappearing: false},
        {x: 15, y: 17, color: "gold", disappearing: true},
    ],

    5: [
        {x: 2, y: 6, color: "green", disappearing: false},
        {x: 2, y: 10, color: "blue", disappearing: false},
        {x: 20, y: 10, color: "blue", disappearing: false},
        {x: 6, y: 10, color: "red", disappearing: false},
        {x: 6, y: 6, color: "red", disappearing: false},
        {x: 16, y: 6, color: "red", disappearing: false},
        {x: 16, y: 10 , color: "red", disappearing: false},
    ],

    6: [
        {x: 2, y: 6, color: "blue", disappearing: false},
        {x: 2, y: 10, color: "red", disappearing: false},
        {x: 20, y: 10, color: "red", disappearing: false},
        {x: 6, y: 10, color: "green", disappearing: false},
        {x: 6, y: 6, color: "green", disappearing: false},
        {x: 16, y: 6, color: "green", disappearing: false},
        {x: 16, y: 10 , color: "green", disappearing: false},
    ],

    7: [
        {x: 2, y: 6, color: "red", disappearing: false},
        {x: 2, y: 10, color: "green", disappearing: false},
        {x: 20, y: 10, color: "green", disappearing: false},
        {x: 6, y: 10, color: "blue", disappearing: false},
        {x: 6, y: 6, color: "blue", disappearing: false},
        {x: 16, y: 6, color: "blue", disappearing: false},
        {x: 16, y: 10 , color: "blue", disappearing: false},
    ],

    8: [
        {x: 7, y: 17, color: "red", disappearing: true},
        {x: 15, y: 17, color: "blue", disappearing: true},
        {x: 2, y: 2, color: "black", disappearing: false},
    ],

    9: [
        {x: 6, y: 17, color: "black", disappearing: true},
        {x: 18, y: 2, color: "gold", disappearing: false},
    ],

    10: [
        {x: 5, y: 19, color: "red", disappearing: true},
        {x: 7, y: 17, color: "red", disappearing: true},
        {x: 12, y: 6, color: "gold", disappearing: false},
        {x: 14, y: 17, color: "red", disappearing: true},
        {x: 16, y: 19, color: "red", disappearing: true},
    ],
};

//Opponent target coordinates use the separated-grid layout and shift right on combined boards.
const opponentTargetLocationsByTrial = {
    1: [
        {x: 7, y: 9, color: "black", disappearing: false},
        {x: 15, y: 9, color: "black", disappearing: false},
    ],

    2: [
        {x: 7, y: 14, color: "black", disappearing: false},
        {x: 15, y: 14, color: "gold", disappearing: false},
    ],

    3: [
        {x: 7, y: 12, color: "gold", disappearing: false},
        {x: 15, y: 12, color: "gold", disappearing: true},
    ],

    4: [
        {x: 7, y: 12, color: "gold", disappearing: false},
        {x: 15, y: 12, color: "gold", disappearing: true},
    ],

    5: [
        {x: 8, y: 6, color: "green", disappearing: false},
        {x: 11, y: 6, color: "blue", disappearing: false},
        {x: 14, y: 6, color: "blue", disappearing: false},
        {x: 2, y: 6, color: "red", disappearing: false},
        {x: 5, y: 6, color: "red", disappearing: false},
        {x: 17, y: 6, color: "red", disappearing: false},
        {x: 20, y:6 , color: "red", disappearing: false},
    ],

    6: [
        {x: 11, y: 6, color: "blue", disappearing: false},
        {x: 8, y: 6, color: "red", disappearing: false},
        {x: 14, y: 6, color: "red", disappearing: false},
        {x: 2, y: 6, color: "green", disappearing: false},
        {x: 5, y: 6, color: "green", disappearing: false},
        {x: 17, y: 6, color: "green", disappearing: false},
        {x: 20, y:6 , color: "green", disappearing: false},
    ],

    7: [
        {x: 11, y: 6, color: "red", disappearing: false},
        {x: 8, y: 6, color: "green", disappearing: false},
        {x: 14, y: 6, color: "green", disappearing: false},
        {x: 2, y: 6, color: "blue", disappearing: false},
        {x: 5, y: 6, color: "blue", disappearing: false},
        {x: 17, y: 6, color: "blue", disappearing: false},
        {x: 20, y:6 , color: "blue", disappearing: false},
    ],

    8: [
        {x: 7, y: 12, color: "red", disappearing: true},
        {x: 15, y: 12, color: "blue", disappearing: true},
    ],

    9: [
        {x: 6, y: 2, color: "gold", disappearing: false},
        {x: 18, y: 13, color: "red", disappearing: true},
    ],

    10: [
        {x: 3, y: 12, color: "red", disappearing: true},
        {x: 7, y: 12, color: "red", disappearing: true},
        {x: 12, y: 6, color: "gold", disappearing: false},
        {x: 14, y: 12, color: "red", disappearing: true},
        {x: 18, y: 12, color: "red", disappearing: true},
    ],
};

//CHANGE THESE NUMBERS TO CHANGE WHAT TARGET THE OPPONENT GOES FOR
//Format - trialNum: targetNum
//NOTE: COMBINED BOARDS COMBINE TARGETS SO THE NUMBER IS DOUBLED (3 would be PLAYER target 3, OPPONENT target 3 would be 6)
const opponentTargetIndexByTrial = {
    1: 0,
    2: 1,
    3: 1,
    4: 1,
    5: 0,
    6: 2,
    7: 1,
    8: 1,
    9: 1,
    10: 2,
}

let targets = [];
let opponentTargets = [];
let opponentAssignedTarget = null;
let collectedPlayerTargets = [];
let experimentTrialData = [];
let experimentSavePayload = null;
let experimentSaveInProgress = false;
let exitVisible = false;
let opponentExitVisible = false;
let trialInitialized = false;
let transitionInProgress = false;
const screenFadeDuration = 600;

let direction = 'up'
let opponentDirection = 'up';

//BUG FIX: key presses wait here and are used one per tick, so two quick turns (e.g. around a corner) aren't lost
let directionQueue = [];

let gameInterval;
let opponentInterval;
let trialStartedAt = null;

//default playerMovementSpeed = 250
let playerMovementSpeed = 300;
let opponentMovementSpeed = playerMovementSpeed / 1.5

let gameStarted = false;
let participantFormOpened = false;

//CHANGE THIS TO CHANGE HOW LONG THE PLAYER WAITS BEFORE THEY CAN MOVE (ms)
// const playerStartDelay = 1500;
const playerStartDelay = 1000;

let playerStartTimeout;
//false during the start delay, so key presses are ignored until the player can actually move
let playerCanMove = false;

//one place to (re)start the game loop, so we don't repeat this block
function startLoop() {
    clearInterval(gameInterval);
    clearTimeout(playerStartTimeout);
    playerCanMove = false;
    const now = Date.now();
    [...targets].forEach(target => {
        if (target.disappearing && !targetFadeStartedAt.has(target)) {
            targetFadeStartedAt.set(target, now);
        }
    });

    //player only starts moving after the delay; the opponent starts straight away
    playerStartTimeout = setTimeout(() => {
        if (!gameStarted) return;
        playerCanMove = true;
        directionQueue = [];
        gameInterval = setInterval(() => {
            move();
            draw();
        }, playerMovementSpeed);
    }, playerStartDelay);

    startOpponentLoop();
}

//stops the player loop AND any pending delayed start
function stopPlayerLoop() {
    clearTimeout(playerStartTimeout);
    clearInterval(gameInterval);
    playerCanMove = false;
}

function startOpponentLoop() {
    clearInterval(opponentInterval);
    if (!gameStarted) return;
    opponentInterval = setInterval(() => {
        moveOpponent();
        draw();
    }, opponentMovementSpeed);
}

function draw(){
    targets = updateTargetDisappearance(targets);
    opponentTargets = updateTargetDisappearance(opponentTargets);
    board.innerHTML = '';
    opponentBoard.innerHTML = '';
    createPlayer();
    createTarget(targets, board);
    if (exitVisible) createExit();
    createOpponent();
    const opponentTargetBoard = roomType === '1' ? board : opponentBoard;
    createTarget(opponentTargets, opponentTargetBoard, 'opponent-target');
    if (opponentExitVisible) createOpponentExit(opponentTargetBoard);
}

function createPlayer(){
    const playerElements = player.map(() => createElement('div', 'player'));
    setPosition(playerElements, player);
    playerElements.forEach(element => board.appendChild(element));
}

function createOpponent(){
    const opponentElements = opponent.map(() => createElement('div', 'opponent-player'));
    setPosition(opponentElements, opponent);
    const targetBoard = roomType === '1' ? board : opponentBoard;
    opponentElements.forEach(element => targetBoard.appendChild(element));
}

function createElement(tag, className) {
    const element = document.createElement(tag);
    element.className = className;
    return element;
}

function setPosition(elements, positions) {
    elements.forEach((element, index) => {
        element.style.gridColumn = positions[index].x;
        element.style.gridRow = positions[index].y;
    });
}


function createTarget(targetPositions, targetBoard = board, className = 'target') {
    const now = Date.now();
    const targetElements = targetPositions.map(target => {
        const element = createElement('div', className);
        element.style.background = target.color;
        if (target.disappearing) {
            const fadeStartedAt = targetFadeStartedAt.get(target) ?? now;
            const elapsed = Math.max(0, now - fadeStartedAt);
            element.style.animation = `target-fade ${targetFadeDuration}ms linear -${elapsed}ms forwards`;
        }
        return element;
    });
    setPosition(targetElements, targetPositions);
    targetElements.forEach(element => targetBoard.appendChild(element));
}

function createExit() {
    const element = createElement('div', 'exit');
    element.setAttribute('aria-label', 'Exit to next trial');
    setPosition([element], [getExitPosition()]);
    board.appendChild(element);
}

function createOpponentExit(targetBoard) {
    const element = createElement('div', 'exit opponent-exit');
    element.setAttribute('aria-label', 'Opponent exit to next trial');
    setPosition([element], [getOpponentExitPosition()]);
    targetBoard.appendChild(element);
}

function getExitPosition() {
    return {x: Math.ceil(column / 2), y: 1};
}

function getOpponentExitPosition() {
    return {x: getOpponentColumnOffset() + Math.ceil(column / 2), y: 1};
}

function getOpponentColumnOffset() {
    return roomType === '1' ? column : 0;
}

function initializeTrial() {
    targets = [];
    opponentTargets = [];
    exitVisible = false;
    opponentExitVisible = false;
    changeRoomType(roomTypeByTrial[trial] || '2');

    player = [{x: Math.ceil(column / 2), y: row}];
    const opponentColumnOffset = getOpponentColumnOffset();
    opponent = [{x: opponentColumnOffset + Math.ceil(column / 2), y: row}];
    direction = 'up';
    opponentDirection = 'up';
    directionQueue = [];

    const trialTargetLocations = targetLocationsByTrial[trial] || [];
    const trialTargetCounts = targetCountByTrial[trial] || {};
    const playerTargetCount = trialTargetCounts.player ?? targetCount;
    const opponentTargetCount = trialTargetCounts.opponent ?? targetCount;
    for (let i = 0; i < playerTargetCount; i++) {
        const target = trialTargetLocations[i]
            ? createTargetData(trialTargetLocations[i])
            : positionTarget(targets);
        if (!target) break;
        targets.push(target);
    }

    const opponentTargetLocations = opponentTargetLocationsByTrial[trial] || [];
    const opponentOccupiedPositions = roomType === '1' ? [...opponent, ...player] : opponent;
    for (let i = 0; i < opponentTargetCount; i++) {
        const target = opponentTargetLocations[i]
            ? createTargetData({
                ...opponentTargetLocations[i],
                x: opponentTargetLocations[i].x + opponentColumnOffset
            })
            : positionTarget(opponentTargets, opponentOccupiedPositions, column, opponentColumnOffset);
        if (!target) break;
        opponentTargets.push(target);
    }

    const trialTargets = targets.map(target => ({target, targetSet: 'player'}));
    if (roomType === '1') {
        trialTargets.push(...opponentTargets.map(target => ({target, targetSet: 'opponent'})));
    }
    const playerAvailableTargets = trialTargets.map(({target, targetSet}) => {
        const record = {...target, targetSet, picked: false};
        targetTrialRecords.set(target, record);
        return record;
    });
    const opponentTargetRecords = opponentTargets.map(target => {
        const record = {...target, picked: false, pickedBy: null};
        opponentTargetTrialRecords.set(target, record);
        return record;
    });
    const opponentTargetList = roomType === '1' ? [...opponentTargets, ...targets] : opponentTargets;
    const configuredOpponentTargetIndex = opponentTargetIndexByTrial[trial] ?? 0;
    const opponentChosenTarget = opponentTargetList[configuredOpponentTargetIndex] || opponentTargetList[0];
    const opponentChosenTargetIndex = opponentTargetList.indexOf(opponentChosenTarget);
    opponentAssignedTarget = opponentChosenTarget || null;
    experimentTrialData.push({
        trial,
        playerAvailableTargets,
        opponentTargetRecords,
        opponentChosenTarget: opponentChosenTarget ? {
            targetIndex: opponentChosenTargetIndex,
            targetSet: opponentTargets.includes(opponentChosenTarget) ? 'opponent' : 'player',
            x: opponentChosenTarget.x,
            y: opponentChosenTarget.y,
            color: opponentChosenTarget.color,
            disappearing: opponentChosenTarget.disappearing
        } : null
    });

    document.getElementById('trial').textContent = `trial: ${trial}`;
    draw();
}

function completeTrial() {
    if (transitionInProgress) return;
    transitionInProgress = true;
    gameStarted = false;
    stopPlayerLoop();
    clearInterval(opponentInterval);

    const screenFade = document.getElementById('screenFade');
    screenFade.classList.add('visible');
    setTimeout(() => {
        if (trial >= trialCap) {

            console.log("Experiment completed. Player-collected targets:", collectedPlayerTargets);
            console.log("Player targets by trial:", experimentTrialData.map(({trial, playerAvailableTargets}) => ({trial, targets: playerAvailableTargets})));
            console.log("Opponent targets by trial:", experimentTrialData.map(({trial, opponentTargetRecords}) => ({trial, targets: opponentTargetRecords})));
            console.log("Opponent chosen target by trial:", experimentTrialData.map(({trial, opponentChosenTarget}) => ({trial, target: opponentChosenTarget})));
            saveExperimentResults();
            experiment.style.display = 'none';
            startText.textContent = "Thank you for participating :)";
            document.querySelectorAll('#startButtonText h2, #startButtonText p').forEach(element => {
                element.style.display = 'none';
            });

            const participantText = document.getElementById("belowStartText")
            participantText.textContent = "Please open the debrief form after completing the experiment."
            participantText.style.display = 'block';
            participantText.parentElement.style.display = 'block';

            const participantFormLink = document.getElementById('participantFormLink');
            participantFormLink.href = 'Participant%20Debrief%20Form%20(September 2021).docx';
            participantFormLink.textContent = 'Open Debrief Form.';
            participantFormLink.parentElement.style.display = 'block';


            document.getElementById('startButton').style.display = 'block';
            document.querySelector('#startButton button').style.display = 'none';
            trial = 1;
            trialInitialized = false;
            targets = [];
            opponentTargets = [];
            exitVisible = false;
            opponentExitVisible = false;
            trialStartedAt = null;
            screenFade.classList.remove('visible');
            transitionInProgress = false;
            return;
        }

        trial++;
        initializeTrial();
        screenFade.classList.remove('visible');
        setTimeout(() => {
            trialStartedAt = Date.now();
            transitionInProgress = false;
            gameStarted = true;
            startLoop();
        }, screenFadeDuration);
    }, screenFadeDuration);
}

function saveExperimentResults() {
    if (experimentSaveInProgress) return;

    if (!experimentSavePayload) {
        experimentSavePayload = {
            schemaVersion: 1,
            submissionId: createSubmissionId(),
            completedAt: new Date().toISOString(),
            trialCap,
            playerCollectedTargets: collectedPlayerTargets.map(target => ({...target})),
            playerTargetsByTrial: experimentTrialData.map(({trial, playerAvailableTargets}) => ({
                trial,
                targets: playerAvailableTargets.map(target => ({...target}))
            })),
            opponentTargetsByTrial: experimentTrialData.map(({trial, opponentTargetRecords}) => ({
                trial,
                targets: opponentTargetRecords.map(target => ({...target}))
            })),
            opponentChosenTargetByTrial: experimentTrialData.map(({trial, opponentChosenTarget}) => ({
                trial,
                target: opponentChosenTarget ? {...opponentChosenTarget} : null
            }))
        };
    }

    experimentSaveInProgress = true;
    const saveStatus = document.getElementById('saveStatus');
    const retrySaveButton = document.getElementById('retrySaveButton');
    saveStatus.textContent = 'Saving experiment results...';
    retrySaveButton.style.display = 'none';

    fetch('save-results.php', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(experimentSavePayload)
    }).then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'The server rejected the results.');
        return result;
    }).then(result => {
        saveStatus.textContent = `Your results were saved successfully. Reference: ${result.submissionId}`;
    }).catch(error => {
        console.error('Unable to save experiment results:', error);
        saveStatus.textContent = 'Your results could not be saved. Please notify the researcher before leaving.';
        retrySaveButton.style.display = 'inline-block';
    }).finally(() => {
        experimentSaveInProgress = false;
    });
}

function createSubmissionId() {
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

function createTargetData(position) {
    return {
        x: position.x,
        y: position.y,
        color: position.color || defaultTargetColor,
        disappearing: position.disappearing === true,
        time: 0
    };
}

//Choose an unoccupied cell for a new target.
function positionTarget(existingTargets = [], occupiedPlayers = player, columns = currentColumns, columnOffset = 0) {
    const occupiedPositions = [...occupiedPlayers, ...existingTargets];
    const availablePositions = [];

    for (let x = columnOffset + 1; x <= columnOffset + columns; x++) {
        for (let y = 1; y <= row; y++) {
            if (!occupiedPositions.some(position => position.x === x && position.y === y)) {
                availablePositions.push({x, y});
            }
        }
    }

    if (availablePositions.length === 0) return null;
    return createTargetData({
        ...availablePositions[Math.floor(Math.random() * availablePositions.length)],
        color: defaultTargetColor,
        disappearing: false
    });
}

function updateTargetDisappearance(targetList = targets, now = Date.now()) {
    return targetList.filter(target => {
        if (!target.disappearing) return true;
        const fadeStartedAt = targetFadeStartedAt.get(target);
        if (fadeStartedAt === undefined) {
            targetFadeStartedAt.set(target, now);
            return true;
        }
        return now - fadeStartedAt < targetFadeDuration;
    });
}

function updateTargetTimes(targetList = targets, now = Date.now()) {
    if (trialStartedAt === null) return;
    targetList.forEach(target => {
        target.time = now - trialStartedAt;
        const targetRecord = targetTrialRecords.get(target);
        if (targetRecord) targetRecord.time = target.time;
        const opponentTargetRecord = opponentTargetTrialRecords.get(target);
        if (opponentTargetRecord) opponentTargetRecord.time = target.time;
    });
}

function move() {
    const now = Date.now();
    targets = updateTargetDisappearance(targets, now);
    updateTargetTimes(targets, now);

    if (exitVisible && isExitPosition(player[0])) {
        completeTrial();
        return;
    }

    //take the next queued turn (if there is one)
    if (directionQueue.length > 0) {
        direction = directionQueue.shift();
    }

    //BUG FIX: make a NEW position instead of editing the head in place.
    //Before, player[0] was changed directly and then unshifted, so the array ended up holding the same object twice.
    const newHead = { x: player[0].x, y: player[0].y };
    switch (direction) {
        case 'up':
            newHead.y--;
            break;
        case 'down':
            newHead.y++;
            break;
        case 'left':
            newHead.x--;
            break;
        case 'right':
            newHead.x++;
            break;
    }

    //BUG FIX: check the wall BEFORE moving. The player stays on the last valid cell, so nothing is ever drawn
    //outside the grid (drawing at row 21 / column 0 made the grid grow an extra row for a frame).
    if (checkCollision(newHead)) {
        gameOver();
        return;
    }

    player.unshift(newHead);
    player.pop();

    const collectibleTargets = roomType === '1' ? [...targets, ...opponentTargets] : targets;
    const collectedTarget = collectibleTargets.find(target => newHead.x === target.x && newHead.y === target.y);
    if (collectedTarget) {
        const collectedAt = Date.now();
        collectedTarget.time = collectedAt - trialStartedAt;
        const targetSet = targets.includes(collectedTarget) ? 'player' : 'opponent';
        const targetRecord = targetTrialRecords.get(collectedTarget);
        if (targetRecord) {
            targetRecord.picked = true;
            targetRecord.time = collectedTarget.time;
        }
        const opponentTargetRecord = opponentTargetTrialRecords.get(collectedTarget);
        if (opponentTargetRecord) {
            opponentTargetRecord.picked = true;
            opponentTargetRecord.pickedBy = 'player';
            opponentTargetRecord.time = collectedTarget.time;
        }
        collectedPlayerTargets.push({...collectedTarget, trial, targetSet});
        console.log("Target collected:", {
            trial,
            targetSet,
            x: collectedTarget.x,
            y: collectedTarget.y,
            color: collectedTarget.color,
            disappearing: collectedTarget.disappearing,
            timeMs: collectedTarget.time
        });
        targets = [];
        if (roomType === '1') opponentTargets = [];
        exitVisible = true;
    }

    if (exitVisible && isExitPosition(newHead)) {
        completeTrial();
    }
}

function moveOpponent() {
    const now = Date.now();
    opponentTargets = updateTargetDisappearance(opponentTargets, now);
    updateTargetTimes(opponentTargets, now);

    if (opponent.length === 0) return;

    const head = opponent[0];
    const targetIndex = opponentTargetIndexByTrial[trial];
    const targetList = roomType === '1' ? [...opponentTargets, ...targets] : opponentTargets;
    const destination = opponentExitVisible ? getOpponentExitPosition() :
        roomType === '2' ? opponentAssignedTarget : targetList[targetIndex] || targetList[0];
    if (!destination) return;

    const opponentColumnOffset = roomType === '1' ? 0 : getOpponentColumnOffset();
    const opponentColumns = roomType === '1' ? currentColumns : column;
    const preferredDirections = [];
    if (destination.x < head.x) preferredDirections.push('left');
    if (destination.x > head.x) preferredDirections.push('right');
    if (destination.y < head.y) preferredDirections.push('up');
    if (destination.y > head.y) preferredDirections.push('down');
    const nextDirection = preferredDirections.find(candidate =>
        !checkCollision(getNextPosition(head, candidate), opponentColumns, opponentColumnOffset)
    );
    if (!nextDirection) return;

    opponentDirection = nextDirection;
    const newHead = getNextPosition(head, opponentDirection);
    opponent[0] = newHead;

    const collectibleTargets = roomType === '1' ? [...opponentTargets, ...targets] : opponentTargets;
    let collectedTarget = null;
    if (roomType === '1') {
        collectedTarget = collectibleTargets.find(target => target.x === newHead.x && target.y === newHead.y);
    } else if (opponentTargets.includes(opponentAssignedTarget) &&
        opponentAssignedTarget.x === newHead.x && opponentAssignedTarget.y === newHead.y) {
        collectedTarget = opponentAssignedTarget;
    }
    if (collectedTarget) {
        collectedTarget.time = Date.now() - trialStartedAt;
        const opponentTargetRecord = opponentTargetTrialRecords.get(collectedTarget);
        if (opponentTargetRecord) {
            opponentTargetRecord.picked = true;
            opponentTargetRecord.pickedBy = 'opponent';
            opponentTargetRecord.time = collectedTarget.time;
        }
        console.log('Opponent target collected:', {
            trial,
            targetSet: opponentTargets.includes(collectedTarget) ? 'opponent' : 'player',
            x: collectedTarget.x,
            y: collectedTarget.y,
            color: collectedTarget.color,
            disappearing: collectedTarget.disappearing,
            timeMs: collectedTarget.time
        });
        if (roomType === '2') {
            opponentTargets = [];
        } else {
            opponentTargets = opponentTargets.filter(target => target !== collectedTarget);
            targets = targets.filter(target => target !== collectedTarget);
        }
        opponentExitVisible = true;
    }

    if (opponentExitVisible && isOpponentExitPosition(newHead)) {
        opponent = [];
        opponentExitVisible = false;
    }
}

function getNextPosition(position, moveDirection) {
    const nextPosition = {x: position.x, y: position.y};
    switch (moveDirection) {
        case 'up':
            nextPosition.y--;
            break;
        case 'down':
            nextPosition.y++;
            break;
        case 'left':
            nextPosition.x--;
            break;
        case 'right':
            nextPosition.x++;
            break;
    }
    return nextPosition;
}

function isExitPosition(position) {
    const exitPosition = getExitPosition();
    return position.x === exitPosition.x && position.y === exitPosition.y;
}

function isOpponentExitPosition(position) {
    const exitPosition = getOpponentExitPosition();
    return position.x === exitPosition.x && position.y === exitPosition.y;
}

//true if the position is outside the board
function checkCollision(position, columns = currentColumns, columnOffset = 0) {
    return position.x < columnOffset + 1 || position.x > columnOffset + columns ||
        position.y < 1 || position.y > row;
}

//player hit a wall: stop, flash the board, then put the player back at the start
function gameOver() {
    console.log("HIT WALL");
    stopPlayerLoop();
    clearInterval(opponentInterval);
    gameStarted = false;
    board.classList.add("crashed");
    setTimeout(resetPlayer, 1000);
}

function resetPlayer() {
    board.classList.remove("crashed");
    player = [{x: Math.ceil(column / 2), y: row}];
    direction = 'up';
    directionQueue = [];
    //Targets are kept where they were, change this if a crash should also reset them
    gameStarted = true;
    startLoop();
}


function handleMovement(event) {
    if (!gameStarted || !playerCanMove) {
        return;
    }

    let newDirection;

    switch (event.key) {
        case 'ArrowUp':
        case 'w':
            newDirection = 'up'
            break;

        case 'ArrowLeft':
        case 'a':
            newDirection = 'left'
            break;

        case 'ArrowDown':
        case 's':
            newDirection = 'down'
            break;

        case 'ArrowRight':
        case 'd':
            newDirection = 'right'
            break;

        default:
            return;
    }

    //stops the arrow keys scrolling the page
    event.preventDefault();

    //only add the turn if it's different from the last thing we're heading in (max 2 waiting)
    const lastDirection = directionQueue.length > 0 ? directionQueue[directionQueue.length - 1] : direction;
    if (newDirection !== lastDirection && directionQueue.length < 2) {
        directionQueue.push(newDirection);
    }
}