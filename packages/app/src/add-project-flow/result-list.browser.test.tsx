import { useCallback, useMemo, type KeyboardEvent } from "react";
import { cleanup, render } from "@testing-library/react";
import { useState } from "react";
import { Text, View } from "react-native";
import { afterEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ResultList, type ResultRow } from "./result-list";
import { moveAddProjectActiveIndex, resolveAddProjectKey } from "./model";

// The shared browser stub pins integer spacing. Use the product tokens here
// so this test also measures the fractional token used by the clone rows.
vi.mock("react-native-unistyles", async (importOriginal) => {
  const module = await importOriginal<typeof import("../../test-stubs/react-native-unistyles")>();
  const { lightTheme } = await import("@/styles/theme");
  return {
    ...module,
    StyleSheet: {
      ...module.StyleSheet,
      create: (styles: Parameters<typeof module.StyleSheet.create>[0]) =>
        module.StyleSheet.create(typeof styles === "function" ? styles(lightTheme) : styles),
    },
  };
});

const Icon = () => <Text>⌘</Text>;
const rows: ResultRow[] = ["orchard", "grove", "garden", "nursery", "forest"].map((name) => ({
  id: name,
  section: "From your other hosts",
  title: `example/${name}`,
  subtitle: "Studio host",
  icon: Icon,
  testID: `repo-${name}`,
}));

function Fixture({ width, height }: { width: number; height: number }) {
  const [selected, select] = useState(0);
  const [committed, commit] = useState("");
  const frameStyle = useMemo(() => ({ width, height }), [width, height]);
  const handleKey = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      const command = resolveAddProjectKey(event, false);
      if (command?.kind === "move") {
        event.preventDefault();
        select((index) => moveAddProjectActiveIndex(index, rows.length, command.direction));
      } else if (command?.kind === "submit") {
        commit(rows[selected].title);
      }
    },
    [selected],
  );
  return (
    <>
      <input aria-label="Repository search" onKeyDown={handleKey} />
      <View style={frameStyle} testID="picker-fixture">
        <ResultList
          rows={rows}
          activeIndex={selected}
          onSelect={select}
          notice={null}
          testID="results"
        />
      </View>
      <output>{committed}</output>
    </>
  );
}

afterEach(cleanup);

function fits(row: HTMLElement, viewport: HTMLElement): boolean {
  const child = row.getBoundingClientRect();
  const parent = viewport.getBoundingClientRect();
  return child.top >= parent.top - 0.1 && child.bottom <= parent.bottom + 0.1;
}

test.each([
  { width: 470, height: 111, name: "reported" },
  { width: 300, height: 111, name: "narrow" },
  { width: 466, height: 190, name: "normal" },
])(
  "shows complete rows and reveals selection in the $name viewport",
  async ({ width, height, name }) => {
    render(<Fixture width={width} height={height} />);
    const viewport = page.getByTestId("results");
    expect(viewport.element().getBoundingClientRect().height).toBeCloseTo(height - 2, 0);
    const first = page.getByTestId("repo-orchard");
    const second = page.getByTestId("repo-grove");
    const heading = page.getByRole("heading", { name: "From your other hosts" });
    await expect.element(heading).toBeVisible();
    await page.screenshot({
      element: page.getByTestId("picker-fixture"),
      path: `.vitest-screenshots/host-rows-${name}.png`,
    });
    expect(parseFloat(getComputedStyle(heading.element()).paddingBottom)).toBeGreaterThanOrEqual(2);
    expect(first.element().getBoundingClientRect().height).toBeCloseTo(44, 0);
    expect(fits(second.element() as HTMLElement, viewport.element() as HTMLElement)).toBe(true);

    const last = page.getByTestId("repo-forest");
    await page.getByRole("textbox", { name: "Repository search" }).click();
    await userEvent.keyboard("{ArrowDown>4/}");
    await expect
      .poll(() => fits(last.element() as HTMLElement, viewport.element() as HTMLElement))
      .toBe(true);
    expect((viewport.element() as HTMLElement).scrollTop).toBeGreaterThan(0);
    await userEvent.keyboard("{Enter}");
    await expect.element(page.getByRole("status")).toHaveTextContent("example/forest");
  },
);
