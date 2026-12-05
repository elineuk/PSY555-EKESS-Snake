"use strict";

//TODO: open part of the room once a target is collected that lets them go to the next room
//TODO: architecture to unload the previous room/load in a new room with the properties we want.
//TODO: hardcode the second player movements
//TODO: get the click time and data out from the website and into a file or into a csv?

//add event listeners
document.addEventListener('DOMContentLoaded', onStart);
document.addEventListener('keydown', handleMovement);

let experiment = document.getElementsByClassName("experiment")[0];

function onStart(){
    console.log("testing");

    //COMMENT OUT WHEN YOU STOP TESTING
    // loadGame();
}

function loadGame(){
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


function changeRoomType(mode) {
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

}

// =================================================================================================================
//GAME LOGIC
// =================================================================================================================

const board = document.getElementById("gameBoard");
const startText = document.getElementById("startText")

//create player at initial position (bottom middle)
//MESS AROUND WITH THIS AS WE DON'T NEED AN ARRAY
let player = [{ x: column / 2 , y: row}];

let trial = 1;
const trialCap = 5;

//CHANGE TO MAKE DISAPPEARING TARGETS - LOWER = FASTER
const targetFadeDuration = 5000;


const targetFadeStartedAt = new WeakMap();
const defaultTargetColor = "#e0b23c";

//Set target properties per trial; any remaining target slots are filled randomly.

//CHANGE THESE FOR TRIALS

const targetLocationsByTrial = {
    1: [
        {x: 15, y: 6, color: "red", disappearing: false},
        {x: 9, y: 11, color: "gold", disappearing: true},
        {x: 10, y: 14, color: "black", disappearing: false}
    ],

    2: [
        {x: 15, y: 6, color: "red", disappearing: false},
        {x: 9, y: 11, color: "gold", disappearing: true},
        {x: 10, y: 14, color: "black", disappearing: false}
    ],

    3: [
        {x: 15, y: 6, color: "red", disappearing: false},
        {x: 9, y: 11, color: "gold", disappearing: true},
        {x: 10, y: 14, color: "black", disappearing: false}
    ],

    4: [
        {x: 15, y: 6, color: "red", disappearing: false},
        {x: 9, y: 11, color: "gold", disappearing: true},
        {x: 10, y: 14, color: "black", disappearing: false}
    ],

    5: [
        {x: 15, y: 6, color: "red", disappearing: false},
        {x: 9, y: 11, color: "gold", disappearing: true},
        {x: 10, y: 14, color: "black", disappearing: false}
    ],
};

//Set each trial's room type: "1" is combined and "2" is separated.
const roomTypeByTrial = {
    1: "2",
    2: "1",
    3: "2",
    4: "2",
    5: "2",
};

const targetCount = 3;
const targetCountByTrial = {};
let targets = [];
let exitVisible = false;
let trialInitialized = false;
let transitionInProgress = false;
const screenFadeDuration = 600;

let direction = 'up'

//BUG FIX: key presses wait here and are used one per tick, so two quick turns (e.g. around a corner) aren't lost
let directionQueue = [];

let gameInterval;
let trialStartedAt = null;
// let playerMovementSpeed = 250;
let playerMovementSpeed = 250;
let opponentMovementSpeed = playerMovementSpeed * 1.02

let gameStarted = false;

//one place to (re)start the game loop, so we don't repeat this block
function startLoop() {
    clearInterval(gameInterval);
    const now = Date.now();
    targets.forEach(target => {
        if (target.disappearing && !targetFadeStartedAt.has(target)) {
            targetFadeStartedAt.set(target, now);
        }
    });
    gameInterval = setInterval(() => {
        move();
        draw();
    }, playerMovementSpeed);
}

function draw(){
    updateTargetDisappearance();
    board.innerHTML = '';
    createPlayer();
    createTarget(targets);
    if (exitVisible) createExit();
}

function createPlayer(){
    const playerElements = player.map(() => createElement('div', 'player'));
    setPosition(playerElements, player);
    playerElements.forEach(element => board.appendChild(element));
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


function createTarget(targetPositions) {
    const now = Date.now();
    const targetElements = targetPositions.map(target => {
        const element = createElement('div', 'target');
        element.style.background = target.color;
        if (target.disappearing) {
            const fadeStartedAt = targetFadeStartedAt.get(target) ?? now;
            const elapsed = Math.max(0, now - fadeStartedAt);
            element.style.animation = `target-fade ${targetFadeDuration}ms linear -${elapsed}ms forwards`;
        }
        return element;
    });
    setPosition(targetElements, targetPositions);
    targetElements.forEach(element => board.appendChild(element));
}

function createExit() {
    const element = createElement('div', 'exit');
    element.setAttribute('aria-label', 'Exit to next trial');
    setPosition([element], [getExitPosition()]);
    board.appendChild(element);
}

function getExitPosition() {
    return {x: Math.ceil(column / 2), y: 1};
}

function initializeTrial() {
    targets = [];
    exitVisible = false;
    changeRoomType(roomTypeByTrial[trial] || '2');

    player = [{x: Math.ceil(column / 2), y: row}];
    direction = 'up';
    directionQueue = [];

    const trialTargetLocations = targetLocationsByTrial[trial] || [];
    const trialTargetCount = targetCountByTrial[trial] ?? targetCount;
    for (let i = 0; i < trialTargetCount; i++) {
        const target = trialTargetLocations[i]
            ? createTargetData(trialTargetLocations[i])
            : positionTarget(targets);
        if (!target) break;
        targets.push(target);
    }

    document.getElementById('trial').textContent = `trial: ${trial}`;
    draw();
}

function completeTrial() {
    if (transitionInProgress) return;
    transitionInProgress = true;
    gameStarted = false;
    clearInterval(gameInterval);

    const screenFade = document.getElementById('screenFade');
    screenFade.classList.add('visible');
    setTimeout(() => {
        if (trial >= trialCap) {
            experiment.style.display = 'none';
            document.getElementById('startButton').style.display = 'block';
            trial = 1;
            trialInitialized = false;
            targets = [];
            exitVisible = false;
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
function positionTarget(existingTargets = []) {
    const occupiedPositions = [...player, ...existingTargets];
    const availablePositions = [];

    for (let x = 1; x <= currentColumns; x++) {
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

function updateTargetDisappearance(now = Date.now()) {
    targets = targets.filter(target => {
        if (!target.disappearing) return true;
        const fadeStartedAt = targetFadeStartedAt.get(target);
        if (fadeStartedAt === undefined) {
            targetFadeStartedAt.set(target, now);
            return true;
        }
        return now - fadeStartedAt < targetFadeDuration;
    });
}

function updateTargetTimes(now = Date.now()) {
    if (trialStartedAt === null) return;
    targets.forEach(target => {
        target.time = now - trialStartedAt;
    });
}

function move() {
    const now = Date.now();
    updateTargetDisappearance(now);
    updateTargetTimes(now);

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

    const collectedTarget = targets.find(target => newHead.x === target.x && newHead.y === target.y);
    if (collectedTarget) {
        const collectedAt = Date.now();
        collectedTarget.time = collectedAt - trialStartedAt;
        console.log("Target collected:", {
            trial,
            x: collectedTarget.x,
            y: collectedTarget.y,
            color: collectedTarget.color,
            disappearing: collectedTarget.disappearing,
            timeMs: collectedTarget.time
        });
        targets = [];
        exitVisible = true;
    }

    if (exitVisible && isExitPosition(newHead)) {
        completeTrial();
    }
}

function isExitPosition(position) {
    const exitPosition = getExitPosition();
    return position.x === exitPosition.x && position.y === exitPosition.y;
}

//true if the position is outside the board
function checkCollision(position) {
    return position.x < 1 || position.x > currentColumns ||
        position.y < 1 || position.y > row;
}

//player hit a wall: stop, flash the board, then put the player back at the start
function gameOver() {
    console.log("HIT WALL");
    clearInterval(gameInterval);
    gameStarted = false;
    board.classList.add("crashed");
    setTimeout(resetPlayer, 1000);
}

function resetPlayer() {
    board.classList.remove("crashed");
    player = [{ x: column / 2, y: row }];
    direction = 'up';
    directionQueue = [];
    //Targets are kept where they were, change this if a crash should also reset them
    gameStarted = true;
    startLoop();
}


function handleMovement(event) {
    if (!gameStarted) {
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