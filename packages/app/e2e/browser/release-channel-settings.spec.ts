import { isNightlyVersion } from "@getpaseo/protocol/release-track";
import type { Page } from "@playwright/test";
import appPackage from "../../package.json";
import { expect, test } from "../support/fixtures";
import {
  chooseReleaseChannel,
  nightlyQuestions,
  openDesktopUpdateSettings,
  releaseChannelRow,
  storedReleaseChannel,
} from "../support/helpers/release-channel";

const NIGHTLY_WARNING =
  "A new Nightly is built from main on days it changes. Things may break. Choose Stable if you rely on Paseo for everyday work.";

async function expectStablePreferenceLinks(page: Page): Promise<void> {
  const row = releaseChannelRow(page);
  if (!isNightlyVersion(appPackage.version)) {
    await expect(row.getByRole("link")).toHaveCount(0);
    return;
  }

  // A Stable preference keeps the installed Nightly until a newer Stable is available.
  await expect(row).toContainText("This Nightly stays installed until Stable catches up");
  await expect(row.getByRole("link", { name: "Report an issue" })).toBeVisible();
  await expect(row.getByRole("link", { name: "View changes" })).toBeVisible();
}

test("choosing Nightly warns first, then links to issues and changes", async ({ page }) => {
  await openDesktopUpdateSettings(page);
  await expectStablePreferenceLinks(page);

  await chooseReleaseChannel(page, "Nightly");

  expect(await nightlyQuestions(page)).toEqual([NIGHTLY_WARNING]);
  await expect.poll(() => storedReleaseChannel(page)).toBe("nightly");
  await expect(releaseChannelRow(page)).toContainText(
    "Built from main on days it changes. Things may break.",
  );
  await expect(
    releaseChannelRow(page).getByRole("link", { name: "Report an issue" }),
  ).toBeVisible();
  await expect(releaseChannelRow(page).getByRole("link", { name: "View changes" })).toBeVisible();

  await chooseReleaseChannel(page, "Stable");

  expect(await nightlyQuestions(page)).toHaveLength(1);
  await expect.poll(() => storedReleaseChannel(page)).toBe("stable");
  await expectStablePreferenceLinks(page);
});

test("declining the Nightly warning stays on Stable", async ({ page }) => {
  await openDesktopUpdateSettings(page, { confirmNightly: false });

  await chooseReleaseChannel(page, "Nightly");

  expect(await nightlyQuestions(page)).toEqual([NIGHTLY_WARNING]);
  expect(await storedReleaseChannel(page)).toBe("stable");
  await expectStablePreferenceLinks(page);
});

test("a stored Beta preference shows as Stable", async ({ page }) => {
  await openDesktopUpdateSettings(page, { releaseChannel: "beta" });

  await expect(
    releaseChannelRow(page).getByRole("button", { name: "Stable", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
});
