# Attendance improvements
- [x] Open day details from the calendar and attendance records.
- [x] Improve attendance layout and provide existing admin actions in day details.
- [x] Verify the signed-in day-details flow and page rendering.

# Professional attendance exports
- [x] Match individual Excel sheets to the uploaded paper attendance form; rendered the print layout and recalculated 64 formulas with no errors (sample total: 380).
- [x] Create detailed per-employee workbooks with formatted daily records and totals.
- [x] Create paginated PDF employee reports with readable tables and signatures.
- [x] Generate test-data Excel/PDF, inspect all PDF pages and verify workbook structure and cached totals.
- [ ] Verify real-data downloads as admin — blocked: injected session redirected to login and a fresh session could not be minted; requires user sign-in.

# Survey Data Converter
- [x] Add a responsive Arabic survey-conversion page with bidirectional file import/export.
- [x] Add editable coordinate preview, validation, offsets, axis swap, elevation toggle, and plot.
- [x] Save the 10 most recent projects locally and verify parsing/serialization for supported formats.
- [x] Verify the signed-in page and file downloads for XLSX → SDR/GSI and DXF board updates in a browser.
- [x] Import a DXF base drawing, render it with survey points, and support pan/zoom plus manual point placement.
- [x] Append imported/manual points to the drawing on download and add DXF output to the office-file conversion workflow.
- [x] Explain the DWG-to-DXF requirement and use PO for point-column labels while still reading legacy PC headers.
