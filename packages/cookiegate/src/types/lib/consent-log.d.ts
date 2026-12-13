import type {
  Shared_ConsentLogFilters,
  Shared_ConsentMethod,
  Shared_ConsentReason,
  Shared_ConsentRecord,
  Shared_ConsentSubmission,
  Shared_ConsentSummary,
} from '../shared.d.ts';

/**
 * Consent Log.
 *
 * @since 1.0.0
 */
export type Lib_ConsentLog_MsPerDay = number;
export type Lib_ConsentLog_MaxClockSkewMs = number;
export type Lib_ConsentLog_Boolean = boolean;
export type Lib_ConsentLog_Number = number;
export type Lib_ConsentLog_OptionalString = string | undefined;
export type Lib_ConsentLog_String = string;

export type Lib_ConsentLog_ParseConsentSubmission_Input = unknown;
export type Lib_ConsentLog_ParseConsentSubmission_AllowedKeys = readonly string[] | undefined;
export type Lib_ConsentLog_ParseConsentSubmission_Returns = Shared_ConsentSubmission;
export type Lib_ConsentLog_ParseConsentSubmission_Parsed = Shared_ConsentSubmission;
export type Lib_ConsentLog_ParseConsentSubmission_KeySet = Set<string>;

export type Lib_ConsentLog_ResolveRecordedAt_RecordedAt = string | undefined;
export type Lib_ConsentLog_ResolveRecordedAt_Now = Date;
export type Lib_ConsentLog_ResolveRecordedAt_Returns = string;
export type Lib_ConsentLog_ResolveRecordedAt_Timestamp = number;

export type Lib_ConsentLog_ComputeConsentSummary_Records = readonly Shared_ConsentRecord[];
export type Lib_ConsentLog_ComputeConsentSummary_Now = Date;
export type Lib_ConsentLog_ComputeConsentSummary_WindowDays = number;
export type Lib_ConsentLog_ComputeConsentSummary_Returns = Shared_ConsentSummary;
export type Lib_ConsentLog_ComputeConsentSummary_Count = number;
export type Lib_ConsentLog_ComputeConsentSummary_CutoffMs = number;

export type Lib_ConsentLog_FilterConsentRecords_Records = readonly Shared_ConsentRecord[];
export type Lib_ConsentLog_FilterConsentRecords_Filters = Shared_ConsentLogFilters;
export type Lib_ConsentLog_FilterConsentRecords_Returns = Shared_ConsentRecord[];
export type Lib_ConsentLog_FilterConsentRecords_BoundMs = number | undefined;
export type Lib_ConsentLog_FilterConsentRecords_QueryString = string;

export type Lib_ConsentLog_PruneConsentRecords_Records = readonly Shared_ConsentRecord[];
export type Lib_ConsentLog_PruneConsentRecords_Options = {
  maxRecords: number;
  retentionDays: number;
  now?: Date | undefined;
};
export type Lib_ConsentLog_PruneConsentRecords_Returns = Shared_ConsentRecord[];
export type Lib_ConsentLog_PruneConsentRecords_CutoffMs = number;
export type Lib_ConsentLog_PruneConsentRecords_Sorted = Shared_ConsentRecord[];
export type Lib_ConsentLog_PruneConsentRecords_SeenConsentIds = Set<string>;
export type Lib_ConsentLog_PruneConsentRecords_Bucket = Shared_ConsentRecord[];

export type Lib_ConsentLog_FormatHowLabel_Method = Shared_ConsentMethod;
export type Lib_ConsentLog_FormatHowLabel_Reason = Shared_ConsentReason;
export type Lib_ConsentLog_FormatHowLabel_Returns = string;
export type Lib_ConsentLog_FormatHowLabel_Base = string;
export type Lib_ConsentLog_FormatHowLabel_Suffix = string;

export type Lib_ConsentLog_FormatWhereLabel_Country = string;
export type Lib_ConsentLog_FormatWhereLabel_Region = string;
export type Lib_ConsentLog_FormatWhereLabel_Returns = string;
export type Lib_ConsentLog_FormatWhereLabel_Trimmed = string;

export type Lib_ConsentLog_ExportConsentRecordsCsv_Records = readonly Shared_ConsentRecord[];
export type Lib_ConsentLog_ExportConsentRecordsCsv_TagKeys = readonly string[];
export type Lib_ConsentLog_ExportConsentRecordsCsv_Returns = string;
export type Lib_ConsentLog_ExportConsentRecordsCsv_Header = string[];
export type Lib_ConsentLog_ExportConsentRecordsCsv_Lines = string[];
export type Lib_ConsentLog_ExportConsentRecordsCsv_Row = string[];
export type Lib_ConsentLog_ExportConsentRecordsCsv_Value = string;
export type Lib_ConsentLog_ExportConsentRecordsCsv_ChoiceValue = boolean | null | undefined;
