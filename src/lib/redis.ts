import net from "net";
import tls from "tls";

type RedisSocket = net.Socket | tls.TLSSocket;

const REDIS_URL = process.env.REDIS_URL;
let unavailableLogged = false;

function logRedisFallback(reason: string) {
  if (!unavailableLogged) {
    console.warn(`[Inventory] Redis unavailable, using memory fallback (${reason})`);
    unavailableLogged = true;
  }
}

function encodeCommand(parts: Array<string | number>) {
  return `*${parts.length}\r\n${parts
    .map((part) => {
      const value = String(part);
      return `$${Buffer.byteLength(value)}\r\n${value}\r\n`;
    })
    .join("")}`;
}

function parseRedisReply(buffer: Buffer): unknown {
  const text = buffer.toString("utf8");
  const prefix = text[0];
  const payload = text.slice(1).split("\r\n")[0] ?? "";

  if (prefix === "+") {
    return payload;
  }

  if (prefix === ":") {
    return Number(payload);
  }

  if (prefix === "$") {
    const length = Number(payload);
    if (length < 0) {
      return null;
    }

    const start = text.indexOf("\r\n") + 2;
    return text.slice(start, start + length);
  }

  if (prefix === "-") {
    throw new Error(payload || "Redis command failed");
  }

  throw new Error("Unsupported Redis response");
}

class RedisTcpClient {
  private readonly url: URL;

  constructor(redisUrl: string) {
    this.url = new URL(redisUrl);
  }

  private connect() {
    return new Promise<RedisSocket>((resolve, reject) => {
      const port = Number(this.url.port || (this.url.protocol === "rediss:" ? 6380 : 6379));
      const options = {
        host: this.url.hostname,
        port,
      };
      const socket =
        this.url.protocol === "rediss:" ? tls.connect(options) : net.createConnection(options);

      socket.setTimeout(4000);
      socket.once("connect", () => resolve(socket));
      socket.once("secureConnect", () => resolve(socket));
      socket.once("timeout", () => {
        socket.destroy();
        reject(new Error("Redis connection timeout"));
      });
      socket.once("error", reject);
    });
  }

  async command(parts: Array<string | number>) {
    const socket = await this.connect();

    try {
      if (this.url.password) {
        await this.writeCommand(socket, ["AUTH", decodeURIComponent(this.url.password)]);
      }

      const database = this.url.pathname.replace("/", "");
      if (database) {
        await this.writeCommand(socket, ["SELECT", database]);
      }

      return await this.writeCommand(socket, parts);
    } finally {
      socket.end();
    }
  }

  private writeCommand(socket: RedisSocket, parts: Array<string | number>) {
    return new Promise<unknown>((resolve, reject) => {
      const onData = (chunk: Buffer) => {
        cleanup();
        try {
          resolve(parseRedisReply(chunk));
        } catch (error) {
          reject(error);
        }
      };
      const onError = (error: Error) => {
        cleanup();
        reject(error);
      };
      const cleanup = () => {
        socket.off("data", onData);
        socket.off("error", onError);
      };

      socket.once("data", onData);
      socket.once("error", onError);
      socket.write(encodeCommand(parts));
    });
  }
}

const redisClient = REDIS_URL ? new RedisTcpClient(REDIS_URL) : null;

export function getRedisClient() {
  if (!redisClient) {
    logRedisFallback("REDIS_URL missing");
  }

  return redisClient;
}

export function getInventoryStockKey(sku: string) {
  return `inventory:stock:${sku}`;
}

export async function redisGetNumber(key: string) {
  const client = getRedisClient();
  if (!client) {
    return null;
  }

  try {
    const value = await client.command(["GET", key]);
    return value === null ? null : Number(value);
  } catch (error: any) {
    logRedisFallback(error?.message || "GET failed");
    return null;
  }
}

export async function redisSetNumber(key: string, value: number) {
  const client = getRedisClient();
  if (!client) {
    return false;
  }

  try {
    await client.command(["SET", key, Math.trunc(value)]);
    return true;
  } catch (error: any) {
    logRedisFallback(error?.message || "SET failed");
    return false;
  }
}

export async function redisIncrementBy(key: string, quantity: number) {
  const client = getRedisClient();
  if (!client) {
    return null;
  }

  try {
    const value = await client.command(["INCRBY", key, Math.trunc(quantity)]);
    return Number(value);
  } catch (error: any) {
    logRedisFallback(error?.message || "INCRBY failed");
    return null;
  }
}

export async function redisReserveStockLua(key: string, quantity: number) {
  const client = getRedisClient();
  if (!client) {
    return null;
  }

  const script = `
    local current = tonumber(redis.call('GET', KEYS[1]) or '0')
    local quantity = tonumber(ARGV[1])
    if current >= quantity then
      redis.call('DECRBY', KEYS[1], quantity)
      return 1
    end
    return 0
  `;

  try {
    const result = await client.command(["EVAL", script, 1, key, Math.trunc(quantity)]);
    return Number(result) === 1;
  } catch (error: any) {
    logRedisFallback(error?.message || "EVAL failed");
    return null;
  }
}
