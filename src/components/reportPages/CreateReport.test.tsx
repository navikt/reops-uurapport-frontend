import { beforeEach, describe, it, expect, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import CreateReport from "./CreateReport";
import type { Report } from "@src/types";
import { updateReport } from "@src/services/reportServices";

let currentSearch = "";
beforeEach(() => {
  currentSearch = "";
  vi.clearAllMocks();
});

vi.mock("@src/services/reportServices", () => ({
  updateReport: vi.fn().mockResolvedValue({}),
  updateAggregatedReport: vi.fn().mockResolvedValue({}),
}));
vi.mock("@components/Modal/deleteReportModal/DeleteReportModal", () => ({
  default: () => <button type="button">Slett rapport</button>,
}));
vi.mock("@components/Modal/archiveReportModal/ArchiveReportModal", () => ({
  default: () => <button type="button">Arkiver rapport</button>,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/reports/r1",
  useSearchParams: () => new URLSearchParams(currentSearch),
}));

const report = {
  reportId: "r1",
  descriptiveName: "Testrapport",
  url: "https://example.nav.no",
  notes: "Noen notater",
  isPartOfNavNo: false,
  hasWriteAccess: true,
  successCriteria: [
    {
      number: "1.1.1",
      name: "Ikke-tekstlig innhold",
      description: "Tekstalternativ for ikke-tekstlig innhold.",
      wcagUrl:
        "https://www.w3.org/WAI/WCAG21/Understanding/non-text-content.html",
      status: "NOT_TESTED",
    },
  ],
} as unknown as Report;

describe("CreateReport a11y", () => {
  it("filters saved Nei answers using NON_COMPLIANT", () => {
    currentSearch = "filter=NON_COMPLIANT";
    const mixed = {
      ...report,
      successCriteria: [
        {
          ...report.successCriteria[0],
          status: "COMPLIANT",
          name: "Oppfylt krav",
        },
        {
          ...report.successCriteria[0],
          number: "1.2.1",
          status: "NON_COMPLIANT",
          name: "Krav med brudd",
        },
        {
          ...report.successCriteria[0],
          number: "1.3.1",
          status: "NOT_TESTED",
          name: "Ikke testet krav",
        },
      ],
    };
    render(<CreateReport report={mixed} reportType="SINGLE" isAdmin={false} />);
    expect(
      screen.getByRole("heading", { name: "1.2.1 Krav med brudd" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "1.1.1 Oppfylt krav" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "1.3.1 Ikke testet krav" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Nei" })).toBeChecked();
  });

  it("sends NON_COMPLIANT to the save API when selecting Nei", async () => {
    vi.useFakeTimers();
    try {
      render(
        <CreateReport report={report} reportType="SINGLE" isAdmin={false} />,
      );
      fireEvent.click(screen.getByRole("radio", { name: "Nei" }));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(500);
      });
      expect(updateReport).toHaveBeenCalledWith("r1", {
        successCriteria: [
          expect.objectContaining({ number: "1.1.1", status: "NON_COMPLIANT" }),
        ],
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it("has no axe violations (criteria tab)", async () => {
    const { container } = render(
      <CreateReport report={report} reportType="SINGLE" isAdmin={false} />,
    );
    const results = await axe(container);
    expect(results.violations).toEqual([]);
  });

  it("has no axe violations (aggregated type)", async () => {
    const { container } = render(
      <CreateReport report={report} reportType="AGGREGATED" isAdmin={true} />,
    );
    const results = await axe(container);
    expect(results.violations).toEqual([]);
  });

  it("shows archive banner, restore button and read-only fields when archived", async () => {
    const archived = {
      ...report,
      archive: {
        archivedAt: "2026-09-01T10:00:00.000Z",
        archivedBy: "bruker@nav.no",
        reason: "Tjenesten er lagt ned",
      },
    } as unknown as Report;
    const { container } = render(
      <CreateReport report={archived} reportType="SINGLE" isAdmin={false} />,
    );
    expect(screen.getByText("Denne rapporten er arkivert")).toBeTruthy();
    expect(screen.getByText(/Årsak: Tjenesten er lagt ned/)).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Gjenopprett/ })).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Arkiver rapport" }),
    ).toBeNull();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("offers archive (not restore) for a non-archived report with write access", () => {
    render(
      <CreateReport report={report} reportType="SINGLE" isAdmin={false} />,
    );
    expect(
      screen.getByRole("button", { name: "Arkiver rapport" }),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Gjenopprett/ })).toBeNull();
  });

  it("keeps the title before the permitted actions", () => {
    render(<CreateReport report={report} reportType="SINGLE" isAdmin />);
    const heading = screen.getByRole("heading", {
      level: 1,
      name: "Testrapport",
    });
    const archive = screen.getByRole("button", { name: "Arkiver rapport" });
    const deleteButton = screen.getByRole("button", { name: "Slett rapport" });
    expect(
      heading.compareDocumentPosition(archive) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      archive.compareDocumentPosition(deleteButton) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      screen.getByText("Svarene dine lagres automatisk."),
    ).toBeInTheDocument();
  });

  it("respects archive and delete permissions", () => {
    const readOnly = { ...report, hasWriteAccess: false };
    const { rerender } = render(
      <CreateReport report={readOnly} reportType="SINGLE" isAdmin={false} />,
    );
    expect(
      screen.queryByRole("button", { name: "Arkiver rapport" }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Slett rapport" })).toBeNull();

    rerender(<CreateReport report={readOnly} reportType="SINGLE" isAdmin />);
    expect(
      screen.queryByRole("button", { name: "Arkiver rapport" }),
    ).toBeNull();
    expect(
      screen.getByRole("button", { name: "Slett rapport" }),
    ).toBeInTheDocument();
  });

  it("moves focus to the banner on archive and back to the heading on restore", () => {
    const archived = {
      ...report,
      archive: {
        archivedAt: "2026-09-01T10:00:00.000Z",
        archivedBy: "bruker@nav.no",
        reason: null,
      },
    } as unknown as Report;
    const { rerender } = render(
      <CreateReport report={report} reportType="SINGLE" isAdmin />,
    );
    screen.getByRole("button", { name: "Arkiver rapport" }).focus();
    rerender(<CreateReport report={archived} reportType="SINGLE" isAdmin />);
    expect(
      screen
        .getByText("Denne rapporten er arkivert")
        .closest('[role="status"]'),
    ).toHaveFocus();
    expect(
      screen.queryByRole("button", { name: "Arkiver rapport" }),
    ).toBeNull();
    expect(
      screen.getByRole("button", { name: "Slett rapport" }),
    ).toBeInTheDocument();

    screen.getByRole("button", { name: /^Gjenopprett/ }).focus();
    rerender(<CreateReport report={report} reportType="SINGLE" isAdmin />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Testrapport" }),
    ).toHaveFocus();
  });
});

describe("CreateReport team reassignment", () => {
  const teamA = { id: "a", name: "Team A", email: "a@nav.no", members: [] };
  const teamB = { id: "b", name: "Team B", email: "b@nav.no", members: [] };
  const withTeam = { ...report, team: teamA } as unknown as Report;

  const renderMetadata = (
    props: Partial<Parameters<typeof CreateReport>[0]>,
  ) => {
    currentSearch = "tab=metadata";
    return render(
      <CreateReport
        report={withTeam}
        reportType="SINGLE"
        isAdmin={false}
        {...props}
      />,
    );
  };

  it("shows read-only team when the user has no other team to move to", () => {
    renderMetadata({ teamOptions: [teamA] });
    expect(screen.getByText("Ansvarlig team: Team A")).toBeInTheDocument();
    expect(
      screen.queryByRole("combobox", { name: /Ansvarlig team/ }),
    ).toBeNull();
  });

  it("lets a member move the report to another of their teams", async () => {
    renderMetadata({ teamOptions: [teamA, teamB] });
    const select = screen.getByRole("combobox", { name: /Ansvarlig team/ });
    await act(async () => {
      fireEvent.change(select, { target: { value: "b" } });
    });
    expect(updateReport).toHaveBeenCalledWith("r1", { team: teamB });
    expect(select).toHaveValue("b");
  });

  it("reverts the selection when the save fails", async () => {
    vi.mocked(updateReport).mockRejectedValueOnce(new Error("403"));
    renderMetadata({ teamOptions: [teamA, teamB] });
    const select = screen.getByRole("combobox", { name: /Ansvarlig team/ });
    await act(async () => {
      fireEvent.change(select, { target: { value: "b" } });
    });
    expect(select).toHaveValue("a");
  });

  it("does not offer reassignment without write access or on aggregated reports", () => {
    const { unmount } = renderMetadata({
      report: { ...withTeam, hasWriteAccess: false } as Report,
      isAdmin: false,
      teamOptions: [teamA, teamB],
    });
    expect(
      screen.queryByRole("combobox", { name: /Ansvarlig team/ }),
    ).toBeNull();
    unmount();
    renderMetadata({
      reportType: "AGGREGATED",
      isAdmin: true,
      teamOptions: [teamA, teamB],
    });
    expect(
      screen.queryByRole("combobox", { name: /Ansvarlig team/ }),
    ).toBeNull();
  });
});
