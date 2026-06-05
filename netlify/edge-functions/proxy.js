export default async (request, context) => {
  const url = new URL(request.url);
  
  let targetUrl = '';
  const newHeaders = new Headers(request.headers);
  
  if (url.pathname.startsWith('/api/')) {
    targetUrl = `https://cee.buzz/api/android${url.pathname.replace('/api', '')}${url.search}`;
    newHeaders.set('X-Forwarded-For', '100.66.156.85');
    newHeaders.set('X-Real-IP', '100.66.156.85');
    newHeaders.set('Client-IP', '100.66.156.85');
  } 
  else if (url.pathname.startsWith('/video-proxy/')) {
    targetUrl = `http://81.17.225.24${url.pathname.replace('/video-proxy', '')}${url.search}`;
    newHeaders.set('Host', 'cdn.cee.buzz');
  } 
  else if (url.pathname.startsWith('/subtitle-proxy/')) {
    targetUrl = `http://81.17.225.22${url.pathname.replace('/subtitle-proxy', '')}${url.search}`;
    newHeaders.set('Host', 'cnth2.cee.buzz');
  } 
  else if (url.pathname.startsWith('/accounts/')) {
    targetUrl = `https://account.cee.buzz${url.pathname.replace('/accounts', '')}${url.search}`;
  } 
  else {
    return context.next();
  }

  try {
    const proxyRequest = new Request(targetUrl, {
      method: request.method,
      headers: newHeaders,
      body: request.method !== 'GET' && request.method !== 'HEAD' ? request.body : null,
      redirect: 'manual'
    });

    const response = await fetch(proxyRequest);
    
    // Add CORS headers so the browser allows the response
    const responseHeaders = new Headers(response.headers);
    responseHeaders.set('Access-Control-Allow-Origin', '*');
    
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders
    });
  } catch (error) {
    return new Response(`Edge Proxy Error: ${error.message}`, { status: 500 });
  }
};
