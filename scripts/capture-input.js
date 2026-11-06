/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evaluates this file as a callback expression. */
// Capture-only browser setup. Does not modify the application or its actions.
// Feed actual recorded hand-video pixels through getUserMedia's MediaStream
// boundary. The unchanged MediaPipe model performs all landmark inference.
async page => {
  await page.setViewportSize({width:1440,height:900});
  await page.route('**/__evidence/input-pinch.mp4', route => route.fulfill({path:'public/evidence/input-pinch.mp4',contentType:'video/mp4'}));
  await page.evaluate(async () => {
    const video=document.createElement('video');
    video.src='/__evidence/input-pinch.mp4';video.muted=true;video.playsInline=true;
    await video.play();video.pause();video.currentTime=0;video.playbackRate=.6;
    const canvas=document.createElement('canvas');canvas.width=640;canvas.height=480;
    const ctx=canvas.getContext('2d');
    function paint(){ctx.fillStyle='white';ctx.fillRect(0,0,640,480);ctx.drawImage(video,0,0,640,480);requestAnimationFrame(paint);}paint();
    const original=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia=async constraints => constraints?.video ? canvas.captureStream(25) : original(constraints);
    window.__habitatCapture={video,canvas};
  });
  await page.getByRole('button',{name:'Enter the Room'}).click();
  await page.getByRole('button',{name:'Turn hand tracking on'}).click();
  await page.getByRole('status').filter({hasText:'Tracking active'}).waitFor({timeout:30000});
  await page.evaluate(() => {
    const note=document.createElement('div');note.id='capture-provenance';
    note.textContent='Recorded hand input · not a live webcam';
    Object.assign(note.style,{fontSize:'12px',fontWeight:'700',color:'#174c4c',margin:'0 0 8px'});
    document.querySelector('.hand-preview').prepend(note);
    const credit=document.createElement('div');credit.textContent='Pinch footage: GRPH3B18 · CC BY-SA 3.0';
    Object.assign(credit.style,{fontSize:'10px',color:'#465b52',lineHeight:'1.5',marginTop:'7px'});
    document.querySelector('.hand-preview').append(credit);
  });
}
