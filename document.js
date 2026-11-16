let device = String(navigator.userAgent.match(/steam|macos/i)).toLowerCase();

if(
    /iPhone|iPad|iPod/i.test(navigator.userAgent) 
    || 
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
) device = 'ios';

document.documentElement.setAttribute('data-device',device)

// console.log(navigator.userAgent)

// if(device === 'ios'){
//     document.documentElement.style.setProperty('--max-width', `${window.innerHeight}px`);
// }



const $ = s=>document.querySelector(s);
const $$ = s=>[...document.querySelectorAll(s)];
const finalVoteStatusEl = $('.final-vote-status');
const casperEl = $('.casper');
const items = $$('.magi-item');
const bodyEl = document.body;




const randAll = _=>{
    $('.code').innerHTML = 100 + Math.floor(Math.random() * 600);
};

const soundLevel = .22;
let sound = true;
const soundEl = $('.sound');
soundEl.onclick = e=>{
    e.stopPropagation();
    sound = !sound;
    soundEl.setAttribute('data-text',sound?'ON':'OFF');
    if(!sound) stopAll();
    if(audioCtx) soundOutput.gain.setTargetAtTime(sound ? soundLevel : 0, audioCtx.currentTime, .005);
};
soundEl.setAttribute('data-text',sound?'ON':'OFF');

const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioCtx;
let soundInput;
let soundOutput;
let pulseWave;
let activeSound;

function loadAudio(){
    audioCtx = new AudioContext();
    soundInput = audioCtx.createGain();
    soundOutput = audioCtx.createGain();
    soundOutput.gain.value = soundLevel;
    soundInput.connect(soundOutput);
    soundOutput.connect(audioCtx.destination);

    // 三个奇次谐波保留方波的脉冲感，并让边缘更平滑。
    pulseWave = audioCtx.createPeriodicWave(
        new Float32Array(6),
        new Float32Array([0, 1, 0, .27, 0, .1])
    );

    const sampleRate = audioCtx.sampleRate;
    const impulse = audioCtx.createBuffer(2, Math.round(sampleRate * .65), sampleRate);
    const preDelay = Math.round(sampleRate * .012);
    for(let channel = 0; channel < impulse.numberOfChannels; channel++){
        const samples = impulse.getChannelData(channel);
        for(let i = preDelay; i < samples.length; i++){
            samples[i] = (Math.random() * 2 - 1) * Math.exp(-11 * (i - preDelay) / sampleRate);
        }
    }

    const reverb = audioCtx.createConvolver();
    reverb.buffer = impulse;
    const reverbFilter = audioCtx.createBiquadFilter();
    reverbFilter.type = 'lowpass';
    reverbFilter.frequency.value = 3200;
    const reverbLevel = audioCtx.createGain();
    reverbLevel.gain.value = .15;
    soundInput.connect(reverbFilter);
    reverbFilter.connect(reverb);
    reverb.connect(reverbLevel);
    reverbLevel.connect(soundOutput);
}

function playSound(hz, pulseRate = 0){
    if(!AudioContext) return;
    if(!audioCtx) loadAudio();

    const now = audioCtx.currentTime;
    const stopTime = pulseRate ? Infinity : now + .8;
    const oscillator = audioCtx.createOscillator();
    oscillator.frequency.value = hz;
    const envelope = audioCtx.createGain();
    envelope.gain.value = 0;
    envelope.gain.setTargetAtTime(pulseRate ? 1 : .75, now, .005);

    let pulse;
    if(pulseRate){
        pulse = audioCtx.createOscillator();
        pulse.setPeriodicWave(pulseWave);
        pulse.frequency.value = pulseRate;
        const depth = audioCtx.createGain();
        depth.gain.value = .42;
        const modulation = audioCtx.createGain();
        modulation.gain.value = .54;
        pulse.connect(depth);
        depth.connect(modulation.gain);
        oscillator.connect(modulation);
        modulation.connect(envelope);
        pulse.start(now);
    }else{
        oscillator.connect(envelope);
        envelope.gain.setTargetAtTime(0, now + .58, .03);
    }
    envelope.connect(soundInput);

    const voice = { oscillator, pulse, envelope, stopTime };
    activeSound = voice;
    oscillator.onended = ()=>{
        envelope.disconnect();
        if(activeSound === voice) activeSound = null;
    };
    oscillator.start(now);
    if(!pulse) oscillator.stop(stopTime);
}

function stopAll(){
    if(!activeSound) return;

    const { oscillator, pulse, envelope, stopTime } = activeSound;
    activeSound = null;
    const now = audioCtx.currentTime;
    envelope.gain.cancelScheduledValues(now);
    envelope.gain.setTargetAtTime(0, now, .005);
    const fadeEnd = now + .035;
    oscillator.stop(Math.min(stopTime, fadeEnd));
    if(pulse) pulse.stop(fadeEnd);
}

document.addEventListener('visibilitychange',()=>{
    if(document.hidden && audioCtx){
        activeSound = null;
        audioCtx.close();
        audioCtx = null;
    }
});
if(!AudioContext){
    soundEl.setAttribute('data-text','ERR');
}



let volume = 66;
let reject;
const one = _=>{
    const voteStatus = bodyEl.getAttribute('data-status') === 'voting'?'voted':'voting';
    bodyEl.setAttribute(
        'data-status',
        voteStatus
    );



    if(sound){
        stopAll();
        if(voteStatus === 'voted'){
            playSound(reject?3400:2000);
        }else{
            playSound(2200, exMode?30:10);
        }
    }
    
    if(voteStatus === 'voted'){

    }else{
        reject = (Math.random() * 100) > volume;

        if(reject){
            items.forEach(el=>el.setAttribute('data-status','resolve'));
            if(Math.random() > .5){
                casperEl.setAttribute('data-status','reject');
            }else{
                items[Math.floor(items.length*Math.random())].setAttribute('data-status','reject');
                items.forEach(item=>{
                    if( (Math.random() * 100) > volume ){
                        item.setAttribute('data-status','reject');
                    }
                });
            }
            // bodyEl.setAttribute('data-status','data-status="voted"')
            finalVoteStatusEl.setAttribute('data-status','reject');
        }else{
            items.forEach(el=>el.setAttribute('data-status','resolve'));
            finalVoteStatusEl.setAttribute('data-status','resolve');
        }

        bodyEl.setAttribute('data-vote-status',reject?'reject':'resolve');
    
        randAll()
    }
    


};
randAll();
$('.magi-box').onclick = one;
window.onkeydown = e=>{
    const { keyCode } = e;

    if(keyCode === 32){
        one();
    }

}


//reset
$('.reset').onclick = e=>{
    e.stopPropagation();
    stopAll();
    bodyEl.removeAttribute('data-status');
}

$('footer').onclick=e=>e.stopPropagation();


// ex mode
let exMode = false;
const exModeEl = $('.ex-mode');
exModeEl.onclick = e=>{
    e.stopPropagation();

    exMode = !exMode;
    bodyEl.setAttribute('data-ex-mode',exMode);
    exModeEl.setAttribute('data-text',exMode?'ON':'OFF');
};
exModeEl.setAttribute('data-text',exMode?'ON':'OFF');

// input file
const fileEl = $('.file');
fileEl.onclick = e=>{
    e.stopPropagation();
    fileEl.innerText = prompt('INPUT FILE',fileEl.innerText) || 'MAGI_SYS';
}


// volume
const volumeEl = $('.volume');
const volumes = [
    1,
    10,
    33,
    50,
    66,
    90,
    65535,
];
volumeEl.onclick = e=>{
    e.stopPropagation();
    const index = volumes.indexOf(volume);
        
    let nextIndex = index + 1;

    if(nextIndex >= volumes.length){
        nextIndex = 0;
    }

    volume = volumes[nextIndex];

    volumeEl.setAttribute('data-text',volume);
}

// priority
const priorityEl = $('.priority');
let priority = 'A';
const prioritys = [
    'E',
    '+++',
    'A',
    'AA',
    'AAA',
];
priorityEl.onclick = e=>{
    e.stopPropagation();
    const index = prioritys.indexOf(priority);
        
    let nextIndex = index + 1;

    if(nextIndex >= prioritys.length){
        nextIndex = 0;
    }

    priority = prioritys[nextIndex];

    priorityEl.setAttribute('data-text',priority);
}





setTimeout(_=>{
    bodyEl.removeAttribute('data-loading')
},1000);



window._hmt = [];
window.dataLayer = [
    ['js', new Date()],
    ['config', 'G-13BQC1VDD8']
];
window.gtag = function(){dataLayer.push(arguments)};

const headEl = $('head');
const loadScript = (src,cb=_=>{},el) =>{
	el = document.createElement('script');
	el.src = src;
	el.onload=cb;
	headEl.appendChild(el);
};

setTimeout(_=>{
	loadScript('//hm.baidu.com/hm.js?f4e477c61adf5c145ce938a05611d5f0');
	loadScript('//www.googletagmanager.com/gtag/js?id=G-13BQC1VDD8');
},400);
