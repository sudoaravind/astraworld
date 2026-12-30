const {once}=require('node:events')

// Chromium exports full-range JPEG. Convert the display matrix as well
// as the levels so a hardware decoder keeps the garden's pigments.
exports.picture=function picture(fps,streaming){
  return ['-loglevel','error','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','-','-an',
    '-vf','scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709',
    '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
    '-c:v','libx264','-preset','medium','-crf',streaming?'20':'18',
    ...(streaming?['-maxrate','19M','-bufsize','19M']:[]),
    '-g',String(fps),'-pix_fmt','yuv420p',
    // Some FFmpeg builds propagate JPEG's unspecified transfer into
    // the AVC headers even when the output stream has explicit tags.
    '-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0',
    '-movflags','+faststart']
}

// A failed capture can leave FFmpeg blocked on the next frame. Release
// the pipe and wait for it to finish before removing the temporary take.
exports.cancel=async function cancel(encoder){
  if(!encoder||encoder.exitCode!==null||encoder.signalCode!==null)return
  const closed=once(encoder,'close')
  encoder.stdin.destroy()
  encoder.kill()
  await closed
}
