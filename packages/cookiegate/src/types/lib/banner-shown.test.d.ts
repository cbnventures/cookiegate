import type {
  Shared_BannerShownRecord,
  Shared_BannerShownSubmission,
  Shared_BannerShownWeek,
  Shared_ConsentRecord,
} from '../shared.d.ts';

/**
 * Banner Shown Test.
 *
 * @since UNRELEASED
 */
export type Lib_BannerShownTest_String = string;
export type Lib_BannerShownTest_Submission = Shared_BannerShownSubmission;
export type Lib_BannerShownTest_ShownRecord = Shared_BannerShownRecord;
export type Lib_BannerShownTest_ShownRecords = Shared_BannerShownRecord[];
export type Lib_BannerShownTest_ConsentRecord = Shared_ConsentRecord;
export type Lib_BannerShownTest_Method = Shared_ConsentRecord['method'];
export type Lib_BannerShownTest_Reason = Shared_ConsentRecord['reason'];
export type Lib_BannerShownTest_Weeks = Shared_BannerShownWeek[];
export type Lib_BannerShownTest_Week = Shared_BannerShownWeek;
