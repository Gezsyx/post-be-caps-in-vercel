import {
  BadGatewayException,
  GatewayTimeoutException,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { TooManyRequestsException } from '../../common/exceptions/too-many-requests.exception.js';

@Injectable()
export class CanvaMcpService {
  private readonly logger = new Logger(CanvaMcpService.name);

  constructor(private readonly config: ConfigService) {}

  private handleMcpError(error: unknown) {
    const err = error as { status?: number; statusCode?: number; code?: string };
    const status = Number(err?.status ?? err?.statusCode);
    const code = err?.code;

    if (status === 401 || status === 403) {
      return new UnauthorizedException('Autentikasi Canva gagal. Hubungkan ulang akun Canva.');
    }
    if (status === 429) {
      return new TooManyRequestsException('Batas penggunaan Canva tercapai. Coba lagi nanti.');
    }
    if (status === 408 || status === 504 || code === 'ETIMEDOUT' || code === 'ESOCKETTIMEDOUT') {
      return new GatewayTimeoutException('Canva MCP tidak merespons tepat waktu.');
    }
    if (code === 'ECONNRESET' || code === 'ECONNREFUSED' || code === 'ENOTFOUND' || status >= 500) {
      return new ServiceUnavailableException('Layanan Canva MCP sedang tidak tersedia.');
    }
    return new BadGatewayException('Kesalahan saat berkomunikasi dengan Canva MCP.');
  }

  private async withClient<T>(
    accessToken: string,
    operation: (client: Client) => Promise<T>,
  ): Promise<T> {
    const url = this.config.get<string>('CANVA_MCP_URL') || 'https://api.canva.com/connect/v1/mcp';
    const client = new Client({ name: 'vibr-api-canva-generator', version: '1.0.0' });
    const transport = new StreamableHTTPClientTransport(new URL(url), {
      requestInit: { headers: { Authorization: `Bearer ${accessToken}` } },
    });

    try {
      await client.connect(transport);
      return await operation(client);
    } catch (error) {
      this.logger.warn('Canva MCP request failed');
      throw this.handleMcpError(error);
    } finally {
      try {
        await client.close();
      } catch {
        this.logger.warn('Canva MCP client close gagal');
      }
    }
  }

  async listTools(accessToken: string) {
    return this.withClient(accessToken, async (client) => {
      const response = await client.listTools();
      this.logger.log(`Berhasil membaca ${response.tools.length} Canva MCP tools`);
      return response.tools;
    });
  }

  async executeTool(accessToken: string, toolName: string, args: Record<string, unknown>) {
    return this.withClient(accessToken, async (client) => {
      const response = await client.callTool({ name: toolName, arguments: args });
      if (response.isError) {
        const content = response.content as Array<{ type: string; text?: string }>;
        const errorDetails = content
          .filter((item) => item.type === 'text')
          .map((item) => item.text)
          .filter(Boolean)
          .join('\n');
        this.logger.error(
          `Canva MCP tool "${toolName}" error: ${errorDetails.slice(0, 2000) || 'no details'}`,
        );
      }
      return response;
    });
  }
}
