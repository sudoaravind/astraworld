// The development server serves archives as bytes. CDNs may signal
// Content-Encoding, in which case fetch has already expanded them.
export async function archive(url){
  const response=await fetch(url)
  if(!response.ok)throw Error('Could not load '+url.pathname)
  const data=await response.blob()
  const header=new Uint8Array(await data.slice(0,2).arrayBuffer())
  if(header[0]!==31||header[1]!==139)return data.arrayBuffer()
  const stream=data.stream().pipeThrough(new DecompressionStream('gzip'))
  return new Response(stream).arrayBuffer()
}
