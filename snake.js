"use strict";

//TODO: collision so the snake doesnt go into the other side of the board --DONE (see checkCollision)
//TODO: open part of the room once a target is collected that lets them go to the next room
//TODO: target modifiers
//TODO: architecture to unload the previous room/load in a new room with the properties we want.
//TODO: once the logic for room creation works, hardcode the various rooms and target locations
//TODO: hardcode the second player movements
//TODO: get the click time and data out from the website and into a file or into a csv?

//add event listeners
document.addEventListener('DOMContentLoaded', onStart);
document.addEventListener('keydown', handleMovement);
window.addEventListener('resize', fixLayout);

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
    gameStarted = true;
    console.log("GAME STARTED")
    startLoop();

}

//incase i want to redraw the grid(s) based off screen size (?)
function fixLayout(){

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

        //if we were on the far half of the combined board, move the player and target back inside the smaller board
        if (player[0].x > column) player[0].x = column;
        if (target.x > column) target = positionTarget();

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

//THIS IS GOING TO CHANGE FOR OURS.
//MAKE AN ARRAY OF TARGETS?
let target = positionTarget();

let direction = 'up'

//BUG FIX: key presses wait here and are used one per tick, so two quick turns (e.g. around a corner) aren't lost
let directionQueue = [];

let gameInterval;
let playerMovementSpeed = 250;
let opponentMovementSpeed = playerMovementSpeed * 1.02

let gameStarted = false;

//one place to (re)start the game loop, so we don't repeat this block
function startLoop() {
    clearInterval(gameInterval);
    gameInterval = setInterval(() => {
        move();
        draw();
    }, playerMovementSpeed);
}

function draw(){
    board.innerHTML = '';
    createPlayer();
    createTarget();
    //I HAD A WAY OF MAKING MULTIPLE TARGETS BUT IT HAS ISSUES

}

// makeTargets(3);
//
// function makeTargets(targetAmount) {
//     for (let i = 0; i < targetAmount; i++) {
//         createTarget();
//     }
// }

function createPlayer(){
    player.forEach((segment) => {
        const snakeElement = createElement('div', 'player');
        setPosition(snakeElement, segment);
        board.appendChild(snakeElement)
    })
}

function createElement(tag, className) {
    const element = document.createElement(tag);
    element.className = className;
    return element;
}

function setPosition(element, position) {
    element.style.gridColumn = position.x;
    element.style.gridRow = position.y;
}


//AN EXAMPLE OF WHAT OURS WOULD BE LIKE INSTEAD

//TODO: START A TIMER WHEN THE MOVEMENT STARTS

//example target data
// let target = {
//     targetX: 10,
//     targetY: 10,
//     color: 'Red',
//     disappear: false,
//     timeToClick: 0.0
// };


// function setTarget (targetX, targetY, color, disappear, timeToClick) {
//     const targetElement = createElement('div', 'target')
//     setPosition(targetElement, targetX, targetY)
// }

function createTarget() {
    const targetElement = createElement('div', 'target')
    //THIS LETS YOU ADD MULTIPLE TARGETS BUT IT UPDATES THEIR POSITIONS EVERY FRAME
    // const target = positionTarget()
    setPosition(targetElement, target)
    board.appendChild(targetElement)
}

//SINCE WE'RE HARDCODING TARGETS PER LEVEL, THIS IS REDUNDANT LIKELY AND I HAVE COMMENTED WHAT IT MAY LOOK LIKE ABOVE
function positionTarget() {
    const x = Math.floor(Math.random() * currentColumns) + 1;
    const y = Math.floor(Math.random() * row) + 1;
    return {x, y};
}

function move() {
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
    //always remove the tail, the player stays one cell long (this was the "it still increases the size" TODO)
    player.pop();

    //IF YOU TOUCH THE TARGET, GET THE INFO FOR THE TARGET OUT AND SEND IT ALL AS A CSV LATER
    if (newHead.x === target.x && newHead.y === target.y) {
        //MAKE NEW TARGET, WHICH WE DON'T DO AS WE GENERATE A WHOLE NEW BOARD AND STUFF I THINK
        target = positionTarget()
        startLoop();
    }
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
    //the target is kept where it was, change this if a crash should also reset the target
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