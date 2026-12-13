import type { ReactElement } from 'react';

/**
 * Pages - Index - Prompt Markers.
 *
 * @since 0.0.0
 */
export type Pages_Index_PromptMarkers = string[];

/**
 * Pages - Index - Frame Markers.
 *
 * @since 0.0.0
 */
export type Pages_Index_FrameMarkers = string[];

/**
 * Pages - Index - Terminal Line Tone - Line.
 *
 * @since 0.0.0
 */
export type Pages_Index_TerminalLineTone_Line = string;

/**
 * Pages - Index - Terminal Line Tone - Returns.
 *
 * @since 0.0.0
 */
export type Pages_Index_TerminalLineTone_Returns = string;

/**
 * Pages - Index - Terminal Line Tone - First Character.
 *
 * @since 0.0.0
 */
export type Pages_Index_TerminalLineTone_FirstCharacter = string;

/**
 * Pages - Index - Home - Returns.
 *
 * @since 0.0.0
 */
export type Pages_Index_Home_Returns = ReactElement;

/**
 * Pages - Index - Home - Shot Key.
 *
 * @since 0.0.0
 */
export type Pages_Index_Home_ShotKey = string;

/**
 * Pages - Index - Home - Shot Label.
 *
 * @since 0.0.0
 */
export type Pages_Index_Home_ShotLabel = string;

/**
 * Pages - Index - Home - Shot Heading.
 *
 * @since 0.0.0
 */
export type Pages_Index_Home_ShotHeading = string;

/**
 * Pages - Index - Home - Shot Description.
 *
 * @since 0.0.0
 */
export type Pages_Index_Home_ShotDescription = ReactElement;

/**
 * Pages - Index - Home - Shot Link To.
 *
 * @since 0.0.0
 */
export type Pages_Index_Home_ShotLinkTo = string;

/**
 * Pages - Index - Home - Shot Link Label.
 *
 * @since 0.0.0
 */
export type Pages_Index_Home_ShotLinkLabel = string;

/**
 * Pages - Index - Home - Shot Alt.
 *
 * @since 0.0.0
 */
export type Pages_Index_Home_ShotAlt = string;

/**
 * Pages - Index - Home - Shot Terminal Title.
 *
 * @since 0.0.0
 */
export type Pages_Index_Home_ShotTerminalTitle = string;

/**
 * Pages - Index - Home - Shot Output.
 *
 * @since 0.0.0
 */
export type Pages_Index_Home_ShotOutput = string;

/**
 * Pages - Index - Home - Shot.
 *
 * @since 0.0.0
 */
export type Pages_Index_Home_Shot = {
  key: Pages_Index_Home_ShotKey;
  label: Pages_Index_Home_ShotLabel;
  heading: Pages_Index_Home_ShotHeading;
  description: Pages_Index_Home_ShotDescription;
  linkTo: Pages_Index_Home_ShotLinkTo;
  linkLabel: Pages_Index_Home_ShotLinkLabel;
  alt: Pages_Index_Home_ShotAlt;
  terminalTitle: Pages_Index_Home_ShotTerminalTitle;
  output: Pages_Index_Home_ShotOutput;
};

/**
 * Pages - Index - Home - Shots.
 *
 * @since 0.0.0
 */
export type Pages_Index_Home_Shots = Pages_Index_Home_Shot[];
