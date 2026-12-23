import type {
  Shared_BannerShownRecord,
  Shared_BannerShownSubmission,
  Shared_BannerShownWeek,
  Shared_ConsentRecord,
} from '../shared.d.ts';

/**
 * Banner Shown.
 *
 * @since UNRELEASED
 */
export type Lib_BannerShown_MaxPagePathLength = number;
export type Lib_BannerShown_Boolean = boolean;
export type Lib_BannerShown_Number = number;
export type Lib_BannerShown_String = string;
export type Lib_BannerShown_Date = Date;

export type Lib_BannerShown_ParseBannerShownSubmission_Input = unknown;
export type Lib_BannerShown_ParseBannerShownSubmission_Returns = Shared_BannerShownSubmission;

export type Lib_BannerShown_ResolveIsoWeekStart_Returns = string | undefined;

export type Lib_BannerShown_FilterBannerShownRecords_Records = readonly Shared_BannerShownRecord[];
export type Lib_BannerShown_FilterBannerShownRecords_Filters = {
  bannerId?: string | undefined;
  from?: string | undefined;
  to?: string | undefined;
};
export type Lib_BannerShown_FilterBannerShownRecords_Returns = Shared_BannerShownRecord[];
export type Lib_BannerShown_FilterBannerShownRecords_BoundMs = number | undefined;

export type Lib_BannerShown_ComputeBannerShownWeekly_ShownRecords = readonly Shared_BannerShownRecord[];
export type Lib_BannerShown_ComputeBannerShownWeekly_ConsentRecords = readonly Shared_ConsentRecord[];
export type Lib_BannerShown_ComputeBannerShownWeekly_Returns = Shared_BannerShownWeek[];
export type Lib_BannerShown_ComputeBannerShownWeekly_ChosenKeys = Set<string>;
export type Lib_BannerShown_ComputeBannerShownWeekly_SeenKeys = Set<string>;
export type Lib_BannerShown_ComputeBannerShownWeekly_Sorted = Shared_BannerShownRecord[];
export type Lib_BannerShown_ComputeBannerShownWeekly_Tally = {
  shown: number;
  chosen: number;
};
export type Lib_BannerShown_ComputeBannerShownWeekly_Weeks = Map<string, Lib_BannerShown_ComputeBannerShownWeekly_Tally>;
export type Lib_BannerShown_ComputeBannerShownWeekly_Count = number;
