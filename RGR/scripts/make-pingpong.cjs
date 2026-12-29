const ffmpegPath = require('ffmpeg-static');
const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

console.log('FFmpeg binary path:', ffmpegPath);

if (!fs.existsSync(ffmpegPath)) {
  console.error('FFmpeg binary does not exist at:', ffmpegPath);
  process.exit(1);
}

const inputVideo = path.resolve('public/hero-camera.mp4');
const outputVideo = path.resolve('public/hero-camera-loop.mp4');

console.log('Input:', inputVideo);
console.log('Output:', outputVideo);

// We want to create a seamless ping-pong loop:
// 1) Forward video: original
// 2) Reverse video: reverse filter
// 3) Concatenate forward + reverse
// In ffmpeg:
// ffmpeg -i input.mp4 -filter_complex "[0:v]reverse[r];[0:v][r]concat=n=2:v=1[v]" -map "[v]" -an -c:v libx264 -pix_fmt yuv420p -crf 20 -preset fast output.mp4

const cmd = `"${ffmpegPath}" -y -i "${inputVideo}" -filter_complex "[0:v]reverse[r];[0:v][r]concat=n=2:v=1[v]" -map "[v]" -an -c:v libx264 -pix_fmt yuv420p -crf 21 -preset fast "${outputVideo}"`;

console.log('Executing:', cmd);
try {
  execSync(cmd, { stdio: 'inherit' });
  console.log('SUCCESS! Ping-pong video created at:', outputVideo);
} catch (err) {
  console.error('Error generating ping-pong video:', err);
  process.exit(1);
}
