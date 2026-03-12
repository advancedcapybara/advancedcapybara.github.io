
const height = +game.height;
const width = +game.width;

game.width = game.width*2;
game.height = game.height*2;
game.style.width = width+'px';
game.style.height = height+'px';

const farWallWidth = 400;
const farWallHeight = 300;

const platformX = width/2;
const platformY = height/2+165;

const platformWidth = 450;
const platformThickness = 50;
const platformHeight = 75;

const cubePerspectiveOffset = 0.3;

const textBoxConstants = {
	x:width/2,
	y:height/2,
	width:700,
	height:400
};

const buttonConstraints = {
	offsetY:40,
	height:40,
	width:400
};

const gameTitleConstraints = {
	x: width/2,
	y: 280
}

let runs = [];



const hungerMax = 12;

const ctx = game.getContext("2d");
ctx.scale(2,2)

let images = {};

function rect(ctx, x, y, sizex, sizey=sizex){
	ctx.strokeRect(x-sizex/2, y-sizey/2, sizex, sizey);
}

function poly(ctx,...points){
	ctx.beginPath();
	points.reduce((p,c)=>{
		if(p){
			ctx.lineTo(...c);
		}else{
			ctx.moveTo(...c);
		}
		return 1;
	},0);
	ctx.lineTo(...points[0])
	ctx.stroke();
}

// function platformShape(ratio){
// 	const dy = farWallHeight*ratio;
// 	const y = 1-(1-ratio)/2;
// 	const dx = (width-farWallWidth)*y*(1-ratio)/2;
// 	return [
// 		[],
// 		[]
// 	];
// }

function drawBackground(ctx){
	ctx.strokeStyle='#555';
	ctx.lineWidth = 1;
	rect(ctx, width/2, height/2, farWallWidth, farWallHeight);
	ctx.beginPath();
	ctx.moveTo(0,0);
	ctx.lineTo(width/2-farWallWidth/2,height/2-farWallHeight/2);
	ctx.moveTo(width,0);
	ctx.lineTo(width/2+farWallWidth/2,height/2-farWallHeight/2);
	ctx.moveTo(0,height);
	ctx.lineTo(width/2-farWallWidth/2,height/2+farWallHeight/2);
	ctx.moveTo(width,height);
	ctx.lineTo(width/2+farWallWidth/2,height/2+farWallHeight/2);
	ctx.stroke();
	function project([x,y]){
		return [
			(width/2-farWallWidth/2)*y+(width-(width-farWallWidth)*y)*x,
			(height/2-farWallHeight/2)*y
		];
	}
	function projectFloor([x,y]){
		const original = project([x,y]);
		return [original[0],height-original[1]];
	}
	poly(ctx,
		...[
			[0.25,0.25],
			[0.25,0.75],
			[0.75,0.75],
			[0.75,0.25]
		].map(project)
	);
	ctx.fillStyle="#CCC"
	ctx.fill();
	poly(ctx,
		...[
			[0.25,0.25],
			[0.25,0.75],
			[0.75,0.75],
			[0.75,0.25]
		].map(projectFloor)
	);
	ctx.fillStyle="#CCC"
	ctx.fill();
	ctx.fillStyle = 'black';
	ctx.font = '40px sans-serif'
	if(gameState.level){
		const text = "Level " + gameState.level;
		ctx.save()
		ctx.translate(120,200);
		ctx.transform(1, 0.55, 0, 1, 0, 0);
		ctx.fillText(text, 0,0);
		ctx.restore();
		ctx.save()
		ctx.translate(width-250,270);
		ctx.transform(1, -0.7, 0, 1, 0, 0);
		ctx.fillText(text, 0,0);
		ctx.restore();
	}
}

function drawPlatform(ctx){
	ctx.clearRect(platformX - platformWidth/2, platformY - platformThickness/2, platformWidth, platformThickness);
	ctx.strokeStyle='black'
	ctx.lineWidth = 2;
	poly(ctx,
		[platformX - platformWidth/2, platformY - platformThickness/2],
		[platformX - platformWidth/2*0.5, platformY - platformThickness/2 - platformHeight],
		[platformX + platformWidth/2*0.5, platformY - platformThickness/2 - platformHeight],
		[platformX + platformWidth/2, platformY - platformThickness/2]
	);
	ctx.fillStyle = 'white'
	ctx.fill();
	ctx.strokeRect(platformX - platformWidth/2, platformY - platformThickness/2, platformWidth, platformThickness);
	if(gameState.step.game && gameState.step.game.title){
		const text = gameState.step.game.title;
		ctx.fillStyle='black'
		const measurement = ctx.measureText(text)
		ctx.fillText(text, gameTitleConstraints.x-measurement.width/2, gameTitleConstraints.y);
	}
}

function drawCube(ctx,x,y,size, index){
	ctx.strokeStyle='black'
	ctx.lineWidth = 1;
	poly(ctx,
		[x-size/2,y+size/2],
		[x-size/2-size*cubePerspectiveOffset,y+size/2-size*cubePerspectiveOffset],
		[x-size/2-size*cubePerspectiveOffset,y-size/2-size*cubePerspectiveOffset],
		[x+size/2-size*cubePerspectiveOffset,y-size/2-size*cubePerspectiveOffset],
		[x+size/2,y-size/2],
		[x+size/2,y+size/2]
	);
	ctx.fillStyle = 'white'
	ctx.fill();
	ctx.stroke();
	ctx.beginPath();
	ctx.moveTo(x-size/2-size*cubePerspectiveOffset,y-size/2-size*cubePerspectiveOffset)
	ctx.lineTo(x-size/2,y-size/2);
	ctx.stroke();
	ctx.lineWidth = 2;
	ctx.strokeRect(x-size/2,y-size/2,size,size);
	return {
		x:x-size/2,
		y:y-size/2,
		xx:x+size/2,
		yy:y+size/2,
		handler:()=>{
			const currentRun = runs[0];
			const currentDay = currentRun[gameState.step.game.title] || (currentRun[gameState.step.game.title] = {took:0})
			currentDay.took++;
			gameState.step.game.platform[index]=0
			gameState.hunger = Math.min(hungerMax, gameState.hunger+1);
			drawScene(ctx);
		}
	};
}

function drawOffering(ctx, boxes){
	const cubePlatformOffsetX = 45;
	const cubePlatformOffsetY = 10;
	const cubeSize = 40;
	const cubesCount = 6;

	function drawCubesRow(cubePlatformOffsetX, cubePlatformOffsetY, cubesCount,boxes, offset){
		return Array.from({length:cubesCount}).map((c,i)=>i).filter(i=>boxes[i]).map((i)=>{
			return drawCube(
				ctx,
				platformX - platformWidth/2 + cubePlatformOffsetX + (platformWidth - cubePlatformOffsetX * 2) / cubesCount * (0.5+i),
				platformY - platformThickness/2 - cubePlatformOffsetY - cubeSize/2,
				cubeSize,
				offset+i
			);
		})
	}
	return drawCubesRow(90, 40, 4, boxes.slice(0,4), 0).concat(drawCubesRow(45, 10, 6, boxes.slice(4), 4));
}

function drawHungerbar(ctx, hits, hitsMax){
	const rect = [width-220, height-55, 205, 30];
	ctx.clearRect(...rect);
	const hungerRect = [rect[0],rect[1],rect[2]/hitsMax*hits, rect[3]];
	if(hits==hitsMax){
		ctx.fillStyle='green'
	}else if(hits/hitsMax<0.25){
		ctx.fillStyle='orange'
	}else{
		ctx.fillStyle = 'yellow'
	}
	ctx.fillRect(...hungerRect)
	ctx.strokeStyle = 'black'
	ctx.lineWidth = 2;
	ctx.strokeRect(...rect);
	//ctx.drawImage(images.skull, width-275, height-75);
	ctx.strokeStyle = '#BBB';
	const overshoot = 10;
	const middle = rect[0]+rect[2]/2-2;
	ctx.moveTo(middle, rect[1]-overshoot);
	ctx.lineTo(middle, rect[1]+rect[3]+overshoot);
	ctx.stroke();
	ctx.fillStyle='black'
	const text = "hunger";
	ctx.font = 'bold 20px sans-serif';
	const {width:textWidth} = ctx.measureText(text);
	ctx.fillText(text,middle-textWidth/2, rect[1]+rect[3]*2/3);

}

const initialText = "You know why you are here.\nOn all 7 levels, there's someone no better or worse than you:\nmen, women and children.\nIt's up to you to survive.\nRemember: the platform only goes down.";

function displayText(ctx,text, x, y){
	ctx.fillStyle = "black";
	ctx.font = '20px sans-serif';
	const lineHeight = 30;
	const lines = text.split("\n");
	const boxes = lines.map(l=>[l,ctx.measureText(l)]);

	const width = boxes.reduce((p,e)=>p+e[1].width,0);
	const height = boxes.reduce((p,e)=>p+lineHeight,0);

	boxes.reduce((p,c)=>{
		ctx.fillText(c[0], x - c[1].width/2, y + p);
		return p + lineHeight;
	},-height/2);
}


function drawTextMiniOverlay(ctx, buttonText){
	const textBoxConstants = {
		x:250,
		y:125,
		width:300,
		height:60,
		offsetY:40
	};
	const buttonConstraints = textBoxConstants;
	const rect = [textBoxConstants.x-textBoxConstants.width/2,textBoxConstants.y-textBoxConstants.height/2,textBoxConstants.width,textBoxConstants.height]
	ctx.clearRect(...rect);
	ctx.strokeStyle='black'
	ctx.lineWidth=2
	ctx.strokeRect(...rect);
	//displayText(ctx, text, textBoxConstants.x, textBoxConstants.y);
	if(buttonText){
		const buttonCoordinates = [textBoxConstants.x- buttonConstraints.width/2, textBoxConstants.y+textBoxConstants.height/2- buttonConstraints.offsetY- buttonConstraints.height/2,buttonConstraints.width,buttonConstraints.height];
		//ctx.fillStyle='lightgreen'
		//ctx.fillRect(...buttonCoordinates);
		//ctx.strokeRect(...buttonCoordinates);
		ctx.font = "40px sans-serif"
		const measurement = ctx.measureText(buttonText);
		ctx.fillStyle='black'
		ctx.fillText(buttonText, textBoxConstants.x- measurement.width/2, textBoxConstants.y+textBoxConstants.height/2- buttonConstraints.offsetY+20)
		return [buttonCoordinates];
	}else{
		return []
	}
}

function drawTextOverlay(ctx, text, buttonText){
	const rect = [textBoxConstants.x-textBoxConstants.width/2,textBoxConstants.y-textBoxConstants.height/2,textBoxConstants.width,textBoxConstants.height]
	ctx.clearRect(...rect);
	ctx.strokeStyle='black'
	ctx.lineWidth=2
	ctx.strokeRect(...rect);
	displayText(ctx, text, textBoxConstants.x, textBoxConstants.y);
	if(buttonText){
		const buttonCoordinates = [textBoxConstants.x- buttonConstraints.width/2, textBoxConstants.y+textBoxConstants.height/2- buttonConstraints.offsetY- buttonConstraints.height/2,buttonConstraints.width,buttonConstraints.height];
		ctx.fillStyle='lightgreen'
		ctx.fillRect(...buttonCoordinates);
		ctx.strokeRect(...buttonCoordinates);
		const measurement = ctx.measureText(buttonText);
		ctx.fillStyle='black'
		ctx.fillText(buttonText, textBoxConstants.x- measurement.width/2, textBoxConstants.y+textBoxConstants.height/2- buttonConstraints.offsetY+6)
		return [buttonCoordinates];
	}else{
		return []
	}
}

const doneButtonConstants = {
	x:width-300,
	y:height-150,
	width: 80,
	height: 30
}

function drawDoneButton(ctx){
	const rect = [doneButtonConstants.x-doneButtonConstants.width/2,doneButtonConstants.y-doneButtonConstants.height/2,doneButtonConstants.width,doneButtonConstants.height];
	ctx.fillStyle='lightgreen'
	ctx.fillRect(...rect);
	ctx.strokeStyle="black";
	ctx.lineWidth = 2;
	ctx.strokeRect(...rect);
	const text = "Done";
	const measurement = ctx.measureText(text);
	ctx.fillStyle = 'black'
	ctx.fillText(text,doneButtonConstants.x-measurement.width/2,doneButtonConstants.y+5);
	const [x,y,w,h] = rect;
	return {
		x,
		y,
		xx:x+w,
		yy:y+h,
		handler:()=>{
			nextStep()
		}
	}
}


function drawScene(ctx){
	ctx.clearRect(0,0,width,height);
	drawBackground(ctx);
	drawHungerbar(ctx, gameState.hunger, hungerMax);
	if(gameState.step.miniPopup){
		const handler = gameState.step.miniPopup.customHandler;
		handlers =  drawTextMiniOverlay(ctx, gameState.step.miniPopup.buttonText).map(([x,y,w,h])=>({x,y,xx:x+w,yy:y+h,handler}));
	}else if(gameState.step.popup){
		const popupHandler = gameState.step.popup.customHandler || (()=>nextStep());
		handlers =  drawTextOverlay(ctx, gameState.step.popup.text, gameState.step.popup.buttonText).map(([x,y,w,h])=>({x,y,xx:x+w,yy:y+h,handler:popupHandler}));
	}else{
		if(gameState.step.game){
			drawPlatform(ctx);
			handlers = drawOffering(ctx, gameState.step.game.platform);
			handlers.push(drawDoneButton(ctx))
		}else{
			handlers=[];
		}
	}
}

let gameState = {
	stepCounter:0,
	step:{},
	hunger:6,
	level:"?"
};

let handlers = [];

function copyStep(step){
	return {
		...step,
		...(step.game?{
			game:{
				...step.game,
				platform:(step.game.platform||[]).slice()
			}
		}:{})
	}
}

function nextStep(stepNumber=gameState.stepCounter+1){
	if(gameState.step && gameState.step.game && gameState.step.game.hunger){
		gameState.hunger = gameState.hunger + gameState.step.game.hunger;
		if(gameState.hunger<=0){
			gameState.step = {
				popup:{
					text:"You starved",
					buttonText:"Start over"
				}
			}
			gameState.level = '?'
			gameState.stepCounter = -1;
			drawScene(ctx);
			gameState.hunger = 6;
			return;
		}
	}
	gameState.stepCounter = stepNumber;
	//console.log('step',gameState.stepCounter)
	gameState.step = copyStep(scenario[gameState.stepCounter]);
	if(gameState.step.popup && gameState.step.popup.level){
		gameState.level = gameState.step.popup.level;
	}
	drawScene(ctx);
	if(gameState.step.autonext){
		setTimeout(nextStep,gameState.step.autonext*1000)
	}
}

function onClick(x,y){
	handlers.some(h=>{
		if(h.x<x && x<h.xx && h.y<y && y<h.yy){
			h.handler(x,y);
			return true;
		}
	})
}


loadAllImages.then(loadedImages=>{
	images = loadedImages;
	game.addEventListener('click', event=>{
		if(event.ctrlKey && event.altKey){
			console.log(JSON.stringify(runs,0,' '))
		}
		const rect = event.target.getBoundingClientRect()
		onClick(event.x - rect.x, event.y - rect.y);
	})
	nextStep(0);
})

const intro = [{
	miniPopup:{
		buttonText:"Start game",
		customHandler:()=>{
			runs.unshift({});
			nextStep();
		}
		//()=>nextStep()
	}
},
	//{},//clear state
{
	popup:{
		text:initialText,
		buttonText:"Okay"
	}
},{
	popup:{
		text:"You are in luck, you will be on the highest 7th floor for five days",
		buttonText:"Okay",
		level:7
	}
}];

const fiveDays = [{
	popup:{
		text:"Day 1\n10 one-day rations are on the platform",
		buttonText:"Okay"
	}
},{
	game:{
		hunger:-1,
		platform:[1,1,1, 1,1,1, 1,1,1, 1],
		title:"Day 1"
	}
},{autonext:1},{
	popup:{
		text:"Day 2\n10 one-day rations are on the platform",
		buttonText:"Okay"
	}
},{
	game:{
		hunger:-1,
		platform:[1,1,1, 1,1,1, 1,1,1, 1],
		title:"Day 2"
	}
},{autonext:1},{
	game:{
		hunger:-1,
		platform:[1,1,1, 1,1,1, 1,1,1, 1],
		title:"Day 3"
	}
},{autonext:1},{
	game:{
		hunger:-1,
		platform:[1,1,1, 1,1,1, 1,1,1, 1],
		title:"Day 4"
	}
},{autonext:1},{
	game:{
		hunger:-1,
		platform:[1,1,1, 1,1,1, 1,1,1, 1],
		title:"Day 5"
	}
},{autonext:1}];

const intermission1 = [{
	popup:{
		text:"You're moving.",
		buttonText:"Okay",
		level:"?"
	}
},{
	popup:{
		text:"You will be on the 3rd level for five days.",
		buttonText:"Okay",
		level:3
	}
}]

const nextFiveDays = [{
	popup:{
		text:"Day 6\nPlatform is empty",
		buttonText:"Okay"
	}
},{
	game:{
		hunger:-1,
		platform:[0,0,0, 0,0,0, 0,0,0, 0],
		title:"Day 6"
	}
},{autonext:1},{
	game:{
		hunger:-1,
		platform:[0,0,0, 0,0,0, 0,0,0, 0],
		title:"Day 7"
	}
},{autonext:1},{
	game:{
		hunger:-1,
		platform:[0,0,0, 0,0,0, 0,0,0, 0],
		title:"Day 8"
	}
},{autonext:1},{
	game:{
		hunger:-1,
		platform:[0,0,0, 0,0,0, 0,0,0, 0],
		title:"Day 9"
	}
},{autonext:1},{
	game:{
		hunger:-1,
		platform:[0,0,0, 0,0,0, 0,0,0, 0],
		title:"Day 10"
	}
}];


const intermission2 = [{
	popup:{
		text:"You're moving.",
		buttonText:"Okay",
		level:"?"
	}
},{
	popup:{
		text:"You will be on 6th level for five days.",
		buttonText:"Okay",
		level:6
	}
}];

const finalFiveDays = [{
	game:{
		hunger:-1,
		platform:[1,0,1, 1,1,0, 1,0,1, 1],
		title:"Day 11"
	},
},{autonext:1},{
	game:{
		hunger:-1,
		platform:[1,1,0, 1,0,0, 1,1,1, 1],
		title:"Day 12"
	},
},{autonext:1},{
	game:{
		hunger:-1,
		platform:[1,1,1, 1,1,1, 1,0,0, 0],
		title:"Day 13"
	},
},{autonext:1},{
	game:{
		hunger:-1,
		platform:[1,1,1, 1,1,1, 1,0,0, 0],
		title:"Day 14"
	},
},{autonext:1},{
	game:{
		hunger:-1,
		platform:[1,1,1, 1,1,1, 1,0,0, 0],
		title:"Day 15"
	},
}];

const outro = [{
	popup:{
		text:"You've survived!",
		final:true
	}
}]

const scenario = [
	...intro,
	...fiveDays,
	...intermission1,
	...nextFiveDays,
	...intermission2,
	...finalFiveDays,
	...outro
]