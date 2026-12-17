const region = 'uksouth';
const headers = { 'cache-control': 'no-store', 'content-type': 'application/json' };

async function configuration() {
  // Provided by the Lambda Node.js runtime. Read on each request so removal disables issuance.
  const { SSMClient, GetParameterCommand } = await import('@aws-sdk/client-ssm');
  const client = new SSMClient({ maxAttempts: 1 });
  const response = await client.send(new GetParameterCommand({
    Name: process.env.PARAMETER, WithDecryption: true,
  }));
  return JSON.parse(response.Parameter.Value);
}

export async function issue(event, read = configuration, request = fetch) {
  if (event.routeKey !== 'POST /token' || event.body ||
      event.headers?.origin !== 'https://read.xyzzy.engineering') {
    return { statusCode: 403, headers, body: '{}' };
  }
  try {
    const config = await read();
    if (config.sku !== 'F0' || config.region !== region || !config.key || config.lock !== 'ReadOnly') {
      throw new Error('Free Speech resource required');
    }
    const response = await request('https://uksouth.api.cognitive.microsoft.com/sts/v1.0/issueToken', {
      method: 'POST', headers: { 'Ocp-Apim-Subscription-Key': config.key },
      redirect: 'error', signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) throw new Error('No token');
    const token = await response.text();
    if (!token) throw new Error('Empty token');
    return { statusCode: 200, headers, body: JSON.stringify({ token, region }) };
  } catch (error) {
    if (error?.name === 'ParameterNotFound') return { statusCode: 204, headers };
    // Do not log keys, tokens, headers or provider errors.
    return { statusCode: 503, headers, body: '{}' };
  }
}

export const handler = async (event) => issue(event);
