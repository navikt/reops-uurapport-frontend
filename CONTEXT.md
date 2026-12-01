# uurapport

Tool for Nav teams to write and track accessibility (WCAG) reports.

## Language

**Report** (rapport): a WCAG self-assessment of one URL/service, owned by exactly one Team (or temporarily none).
**Aggregated report** (samlerapport): a report composed of several Reports, possibly from several Teams.
**Owning team** (ansvarlig team): the Team a Report counts toward on dashboards and deadlines.
**Unassigned report**: a Report with no Owning team; any eligible user may claim it via Reassign.
**Reassign** (endre team): change a Report's Owning team.
- Admins may reassign any Report to any Team.
- Other users may reassign a Report if they have write access to it AND are a member of the target Team.
- Archived Reports cannot be reassigned.
- Only single Reports, not Aggregated reports. Aggregated reports that include a reassigned Report keep the link.
- No separate history; recorded via last-updated-by/last-changed like other edits.
