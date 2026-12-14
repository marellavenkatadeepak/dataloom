import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import LogsPanel from "./LogsPanel";
import { formatTransformationDetails as format } from "./formatTransformationDetails";

describe("transformation details", () => {
  it("distinguishes zero, empty text, and a missing-value check", () => {
    expect(format({ parameters: { column: "Age", condition: "=", value: 0 } })).toBe("Age = 0");
    expect(format({ parameters: { column: "City", condition: "=", value: "" } })).toBe('City = ""');
    expect(format({ parameters: { column: "City", condition: "is_empty" } })).toBe("City is empty");
  });

  it("shows sort priority and direction", () => {
    expect(
      format({
        sort_params: { criteria: [{ column: "City" }, { column: "Age", ascending: false }] },
      }),
    ).toBe("Sort by City ↑, Age ↓");
    expect(format({ sort_params: { column: "Age" } })).toBe("Sort by Age ↑");
  });

  it("shows the active parameters and omits null fields", () => {
    expect(
      format({ parameters: null, fill_empty_params: { fill_value: 20, strategy: "custom" } }),
    ).toBe("Fill Value: 20, Strategy: custom");
    expect(format({ drop_duplicate: { columns: ["Id", "City"], keep: "last" } })).toBe(
      "Columns: Id, City, Keep: last",
    );
    expect(format({ groupby_params: { group_by: ["City"], agg_func: "sum" } })).toBe(
      "Group By: City, Agg Func: sum",
    );
    expect(format({ string_replace_params: { column: "City", case_sensitive: false } })).toBe(
      "Column: City, Case Sensitive: No",
    );
    expect(format({ operation_type: "unknown_action" })).toBe("Unknown Action");
    expect(format({})).toBe("-");
  });

  it("renders a details cell and spans all four columns for an empty log", () => {
    const { rerender } = render(
      <LogsPanel
        logs={[
          {
            id: 1,
            action_type: "filter",
            timestamp: "2026-01-01T00:00:00Z",
            applied: true,
            action_details: { parameters: { column: "Age", condition: ">", value: "25" } },
          },
        ]}
      />,
    );
    expect(screen.getByRole("columnheader", { name: "Details" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "Age > 25" })).toBeInTheDocument();
    rerender(<LogsPanel logs={[]} />);
    expect(screen.getByRole("cell")).toHaveAttribute("colspan", "4");
  });

  it("truncates long details and exposes the full value through the hover title", () => {
    const columns = Array.from({ length: 15 }, (_, index) => `Column${index + 1}`);
    const actionDetails = { drop_duplicate: { columns, keep: "first" } };
    const fullDetails = format(actionDetails);
    render(
      <LogsPanel
        logs={[
          {
            id: 2,
            action_type: "dropDuplicate",
            timestamp: "2026-01-01T00:00:00Z",
            applied: true,
            action_details: actionDetails,
          },
        ]}
      />,
    );

    const details = screen.getByTitle(fullDetails);
    expect(details).toHaveClass("truncate");
    expect(details).toHaveTextContent(fullDetails);
  });

  it("keeps short details fully visible and matches the hover title", () => {
    const actionDetails = { parameters: { column: "Age", condition: ">", value: "25" } };
    const fullDetails = format(actionDetails);
    render(
      <LogsPanel
        logs={[
          {
            id: 3,
            action_type: "filter",
            timestamp: "2026-01-01T00:00:00Z",
            applied: true,
            action_details: actionDetails,
          },
        ]}
      />,
    );

    const details = screen.getByTitle(fullDetails);
    expect(details).toHaveTextContent(fullDetails);
    expect(details).toBeVisible();
  });
});
