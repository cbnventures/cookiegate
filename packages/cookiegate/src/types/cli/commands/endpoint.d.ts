import type { Shared_CookieGateConfig } from '../../shared.d.ts';

/**
 * Endpoint - Get Deployment Record Path.
 *
 * @since 1.1.0
 */
export type Cli_Commands_Endpoint_GetDeploymentRecordPath_ConfigPath = string;
export type Cli_Commands_Endpoint_GetDeploymentRecordPath_Returns = string;

/**
 * Endpoint - Read Deployed Url.
 *
 * @since 1.1.0
 */
export type Cli_Commands_Endpoint_ReadDeployedUrl_ConfigPath = string;
export type Cli_Commands_Endpoint_ReadDeployedUrl_Returns = string | undefined;
export type Cli_Commands_Endpoint_ReadDeployedUrl_RecordPath = string;
export type Cli_Commands_Endpoint_ReadDeployedUrl_Parsed = {
  success: true;
  data: {
    url: string;
  };
} | {
  success: false;
};

/**
 * Endpoint - Resolve Default Endpoint.
 *
 * @since 1.1.0
 */
export type Cli_Commands_Endpoint_ResolveDefaultEndpoint_Config = Shared_CookieGateConfig;
export type Cli_Commands_Endpoint_ResolveDefaultEndpoint_ConfigPath = string | undefined;
export type Cli_Commands_Endpoint_ResolveDefaultEndpoint_Returns = string | undefined;
export type Cli_Commands_Endpoint_ResolveDefaultEndpoint_BaseDomain = string;
export type Cli_Commands_Endpoint_ResolveDefaultEndpoint_DeployedUrl = string | undefined;
export type Cli_Commands_Endpoint_ResolveDefaultEndpoint_Hostname = string;

/**
 * Endpoint - Save Deployed Url.
 *
 * @since 1.1.0
 */
export type Cli_Commands_Endpoint_SaveDeployedUrl_ConfigPath = string;
export type Cli_Commands_Endpoint_SaveDeployedUrl_Url = string;
export type Cli_Commands_Endpoint_SaveDeployedUrl_Returns = void;
export type Cli_Commands_Endpoint_SaveDeployedUrl_RecordPath = string;
