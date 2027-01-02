"use strict";

// Define grid size
const previewWidth = 4;
const previewHeight = 4;
const width = 10;
const height = 20;
let timerId = null;
let playing = false;
let gameIsOver = false;
let level = 0;
let musicPaused = null;

// Define smallTetrominos
const smallTetrominoes = [
	[1, previewWidth + 1, 2 * previewWidth + 1, 2],               // lTetromino
	[0, previewWidth, previewWidth + 1, 2 * previewWidth + 1],    // zTetromino
	[1, previewWidth, previewWidth + 1, previewWidth + 2],      // tTetromino
	[0, 1, previewWidth, previewWidth + 1],                   // oTetromino
	[1, previewWidth + 1, 2 * previewWidth + 1, 3 * previewWidth + 1] // iTetromino
];

// Define tetrominos
const lTetromino = [
	[1, width + 1, 2 * width + 1, 2],
	[width, width + 1, width + 2, 2 * width + 2],
	[1, width + 1, 2 * width + 1, 2 * width],
	[width, 2 * width, 2 * width + 1, 2 * width + 2]
];

const zTetromino = [
	[0, width, width + 1, 2 * width + 1],
	[width + 1, width + 2, 2 * width, 2 * width + 1],
	[0, width, width + 1, 2 * width + 1],
	[width + 1, width + 2, 2 * width, 2 * width + 1]
];

const tTetromino = [
	[1, width, width + 1, width + 2],
	[1, width + 1, width + 2, 2 * width + 1],
	[width, width + 1, width + 2, 2 * width + 1],
	[1, width, width + 1, 2 * width + 1]
];

const oTetromino = [
	[0, 1, width, width + 1],
	[0, 1, width, width + 1],
	[0, 1, width, width + 1],
	[0, 1, width, width + 1]
];

const iTetromino = [
	[1, width + 1, 2 * width + 1, 3 * width + 1],
	[width, width + 1, width + 2, width + 3],
	[1, width + 1, 2 * width + 1, 3 * width + 1],
	[width, width + 1, width + 2, width + 3]
];

const theTetrominoes = [lTetromino, zTetromino, tTetromino, oTetromino, iTetromino];


function main() {

	const previewGrid = $(".preview-grid");
	const grid = $(".grid");
	const startBtn = $("#btn-play");
	const scoreDisplay = $("#score-display");
	const linesDisplay = $("#lines-display");
	const levelDisplay = $("#level-display");
	let currentPosition = 4;
	let score = 0;
	let lines = 0;

	function getRandom() {
		return Math.floor(Math.random() * theTetrominoes.length);
	}

	function createGrids() {
		previewGrid.empty();
		for (let i = 0; i < previewWidth; i++) {
			for (let j = 0; j < previewHeight; j++) {
				previewGrid.append($(`<div></div>`));
			}
		}

		grid.empty();
		for (let i = 0; i < height; i++) {
			for (let j = 0; j < width; j++) {
				if (i != height - 1) {
					grid.append($(`<div></div>`));
				}
				else {
					grid.append($(`<div></div>`, { "class": "block-bottom" }));
				}
			}
		}
	}

	createGrids();

	const previewSquares = $(".preview-grid div").toArray();
	let squares = $(".grid div").toArray();

	//Randomly select a shape
	let random = getRandom();
	let nextRandom = getRandom();
	let currentRotation = 0;
	let current = theTetrominoes[random][currentRotation];

	// Rows that the shape can fall until it freezes
	function getFallDistance() {
		const isFree = position => !$(squares[position]).hasClass("block-frozen")
			&& !$(squares[position]).hasClass("block-bottom");
		let distance = 0;
		while (current.every(index => isFree(currentPosition + index + (distance + 1) * width))) {
			distance++;
		}
		return distance;
	}

	// Show where the shape will land
	function drawFallingPreview() {
		$(squares).removeClass("block-falling-preview");
		const landingPosition = currentPosition + getFallDistance() * width;
		current.forEach(
			index => $(squares[landingPosition + index]).addClass("block-falling-preview")
		);
	}

	// Lock delay settings (allow last-second moves after touching the bottom)
	const lockDelayMs = 500;
	const maxLockResets = 15;
	let freezeTimer = null;
	let lockResets = 0;

	// Draw the shape
	function draw(resetLockTimer = false) {
		drawFallingPreview();
		current.forEach(
			index => $(squares[currentPosition + index]).addClass("block-shape")
		);
		checkFreeze(resetLockTimer);
	}

	// Undraw the shape
	function undraw() {
		current.forEach(
			index => $(squares[currentPosition + index]).removeClass("block-shape")
		);
	}

	// Move shape down
	function moveDown() {
		if (!playing) return;
		if (isTouchingBottom()) {
			checkFreeze();
			return;
		}
		undraw();
		currentPosition += width;
		draw();
	}

	// Move shape to the bottom
	function moveFullDown() {
		if (!playing) return;
		const distance = getFallDistance();
		if (distance > 0) {
			undraw();
			currentPosition += distance * width;
			draw();
		}
		freeze();
	}

	// Move shape right
	function moveRight() {
		if (!playing) return;
		const isAtRightEdge = index => (currentPosition + index) % width === width - 1;
		const collides = index => $(squares[currentPosition + index + 1]).hasClass("block-frozen");
		const bad = current.some(
			index => isAtRightEdge(index) || collides(index)
		);
		if (!bad) {
			undraw();
			currentPosition += 1;
			draw(true);
		}
	}

	// Move shape left
	function moveLeft() {
		if (!playing) return;
		const isAtLeftEdge = index => (currentPosition + index) % width === 0;
		const collides = index => $(squares[currentPosition + index - 1]).hasClass("block-frozen");
		const bad = current.some(
			index => isAtLeftEdge(index) || collides(index)
		);
		if (!bad) {
			undraw();
			currentPosition -= 1;
			draw(true);
		}
	}

	// Rotate shape
	function rotate() {
		if (!playing) return;
		const newRotation = (currentRotation + 1) % current.length;
		const newState = theTetrominoes[random][newRotation];
		const columnPositions = newState.map(index => (index + currentPosition) % width);
		const collides = newState.some(index => {
			const pos = currentPosition + index;
			return pos >= squares.length
				|| $(squares[pos]).hasClass("block-frozen")
				|| $(squares[pos]).hasClass("block-bottom");
		});
		if ((!columnPositions.includes(0) || !columnPositions.includes(width - 1)) && !collides) {
			undraw();
			currentRotation = newRotation;
			current = newState;
			draw(true);
		}
	}

	// Show previous tetromino in previewSquares
	const displayIndex = 0;
	function drawPreview() {
		previewSquares.forEach(
			square => {
				$(square).removeClass("block-shape");
			}
		);
		smallTetrominoes[nextRandom].forEach(
			index => $(previewSquares[displayIndex + index]).addClass("block-shape")
		);
	}

	drawPreview();

	// Check whether the current shape is resting on a frozen block or the bottom
	function isTouchingBottom() {
		return current.some(
			index => $(squares[currentPosition + index + width]).hasClass("block-frozen")
				|| $(squares[currentPosition + index + width]).hasClass("block-bottom")
		);
	}

	function cancelFreeze() {
		if (freezeTimer !== null) {
			clearTimeout(freezeTimer);
			freezeTimer = null;
		}
	}

	function freeze() {
		cancelFreeze();
		lockResets = 0;
		current.forEach(index => {
			$(squares[currentPosition + index]).removeClass("block-shape");
			$(squares[currentPosition + index]).addClass("block-frozen");
		});
		gameOver();
		addScore();
		if (!gameIsOver) {
			random = nextRandom;
			nextRandom = getRandom();
			current = theTetrominoes[random][currentRotation];
			currentPosition = 4;
			draw();
			drawPreview();
		}
		else {
			showGameOver();
		}
	}

	// Freeze the shape after a short lock delay if it is touching the bottom
	function checkFreeze(resetTimer = false) {
		if (!isTouchingBottom()) {
			cancelFreeze();
			return;
		}
		if (!playing) return;
		if (freezeTimer !== null) {
			if (resetTimer && lockResets < maxLockResets) {
				cancelFreeze();
				lockResets += 1;
			}
			else {
				return;
			}
		}
		freezeTimer = setTimeout(() => {
			freezeTimer = null;
			if (playing && isTouchingBottom()) {
				freeze();
			}
		}, lockDelayMs);
	}

	// Game over
	function gameOver() {
		for (let i = width; i < 2 * width; i++) {
			if ($(squares[i]).hasClass("block-frozen")) {
				gameIsOver = true;
				playing = false;
				scoreDisplay.text("END");
				musicOff();
			}
		}
	}

	// Game over message
	function showGameOver() {
		$("#final-score").text(score);
		$("#game-over").addClass("visible");
	}
	function hideGameOver() {
		$("#game-over").removeClass("visible");
	}

	// Add score
	function addScore() {
		for (let i = 0; i < 199; i += width) {
			const row = [i, i + 1, i + 2, i + 3, i + 4, i + 5, i + 6, i + 7, i + 8, i + 9];
			if (row.every(index => squares[index].classList.contains("block-frozen"))) {
				score += 10 + Math.floor(5 * level);
				lines += 1;
				level = Math.floor(lines / 10);
				scoreDisplay.text(score);
				linesDisplay.text(lines);
				levelDisplay.text(level);
				row.forEach(index => {
					$(squares[index]).removeClass("block-frozen").removeClass("block-shape").removeClass("block-falling-preview");
				});
				const squaresRemoved = squares.splice(i, width);
				squares = squaresRemoved.concat(squares);
				squares.forEach(cell => grid.append(cell));
			}
		}
	}

	// Music button
	function musicOn() {
		$("#btn-music").attr("src", "../common/icons/nosound_blue.png");
		music.play();
		music.loop = true;
	}
	function musicOff() {
		$("#btn-music").attr("src", "../common/icons/sound_blue.png");
		music.pause();
	}
	function musicToggle() {
		let music = document.getElementById("music");
		if (music.paused) {
			musicOn();
			musicPaused = false;
		}
		else {
			musicOff();
			musicPaused = true;
		}
	}

	$("#btn-music").click(function (event) {
		musicToggle();
		$("#game").focus();
	});
	document.getElementById("music").volume = 0.2;

	// Start button
	function playToggle() {
		let music = document.getElementById("music");
		$("#game").focus();

		if (playing) {
			playing = false;
			cancelFreeze();
			startBtn.attr("src", "../common/icons/play_blue.png");
			musicOff();

			$("#main-title").css("display", "block");
			$("#subtitle").css("display", "block");
		}
		else {
			playing = true;
			startBtn.attr("src", "../common/icons/pause_blue.png");
			gameIsOver = false;
			hideGameOver();
			checkFreeze();

			if (music.paused && !musicPaused) {
				musicOn();
			}

			if (window.innerWidth < 1100) {
				$("#main-title").css("display", "none");
				$("#subtitle").css("display", "none");
			}
		}
	}
	startBtn.click(playToggle);

	// Falling blocks
	function getInterval() {
		return Math.pow(0.8 - level * 0.007, level) * 1000;
	}
	function blockFall() {
		if (playing) moveDown();
		setTimeout(blockFall, getInterval());
	}
	setTimeout(blockFall, Math.pow(0.8 - level * 0.007, level));

	// Assign functions to keycodes
	function control(e) {
		if (e.keyCode === 39) {
			moveRight();
		}
		else if (e.keyCode === 37) {
			moveLeft();
		}
		else if (e.keyCode === 40) {
			moveDown();
		}
		else if (e.keyCode === 38) {
			rotate();
		}
		else if (e.key === " ") {
			moveFullDown();
		}
		else if (e.key === "p" || e.keyCode === 13) {
			playToggle();
		}
		else if (e.key === "m") {
			musicToggle();
		}
	}
	$(document).keyup(control);

	draw();

	// Assign moves to mobile swipes
	let swiper = new Swipe('body');
	swiper.onLeft(moveLeft);
	swiper.onRight(moveRight);
	swiper.onUp(rotate);
	swiper.onDown(moveFullDown);
	swiper.run();
}

$(main);
