import React from "react";
import { View } from "react-native";
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  createSidebarRowRevealStore,
  SidebarListExtentProvider,
  SidebarListScroll,
  SidebarRowRevealContext,
  useSidebarRevealRow,
} from "./sidebar-list-scroll";

const rowStyle = { height: 40 };
const containerStyle = { height: 160 };
const gapStyle = { height: 800 };

function Row({ id }: { id: string }) {
  const reveal = useSidebarRevealRow(id);
  return <View {...reveal} testID={id} style={rowStyle} />;
}

afterEach(cleanup);

it("ignores an older workspace measurement that finishes after the next jump", async () => {
  const store = createSidebarRowRevealStore();
  const tree = render(
    <View style={containerStyle}>
      <SidebarRowRevealContext.Provider value={store}>
        <SidebarListScroll testID="scroll">
          <View style={gapStyle} />
          <Row id="first" />
          <View style={gapStyle} />
          <Row id="last" />
        </SidebarListScroll>
      </SidebarRowRevealContext.Provider>
    </View>,
  );
  const scroll = tree.getByTestId("scroll");
  const firstRow = tree.getByTestId("first");
  const first = firstRow as unknown as View;
  let finishFirst: (() => void) | undefined;
  const measure = vi.spyOn(first, "measureInWindow").mockImplementation((callback) => {
    const { x, y, width, height } = firstRow.getBoundingClientRect();
    finishFirst = () => callback(x, y, width, height);
  });
  try {
    act(() => store.setState({ request: { key: "first", complete: false } }));
    await waitFor(() => expect(measure).toHaveBeenCalled());
    act(() => store.setState({ request: { key: "last", complete: false } }));
    await waitFor(() => expect(scroll.scrollTop).toBeGreaterThan(0));
    const finalOffset = scroll.scrollTop;
    await act(async () => {
      finishFirst?.();
    });
    expect(scroll.scrollTop).toBe(finalOffset);
  } finally {
    measure.mockRestore();
  }
});

it("brings the final row above the open Archived group", async () => {
  const store = createSidebarRowRevealStore();
  const overlap = 64;
  const tree = render(
    <View style={containerStyle}>
      <SidebarListExtentProvider bottomOverlap={overlap}>
        <SidebarRowRevealContext.Provider value={store}>
          <SidebarListScroll testID="scroll">
            <View style={gapStyle} />
            <Row id="last" />
          </SidebarListScroll>
        </SidebarRowRevealContext.Provider>
      </SidebarListExtentProvider>
    </View>,
  );
  const scroll = tree.getByTestId("scroll");
  const row = tree.getByTestId("last");
  act(() => store.setState({ request: { key: "last", complete: false } }));
  await waitFor(() => {
    const viewport = scroll.getBoundingClientRect();
    const target = row.getBoundingClientRect();
    expect(target.top).toBeGreaterThanOrEqual(viewport.top);
    expect(target.bottom).toBeLessThanOrEqual(viewport.bottom - overlap + 1);
  });
});
