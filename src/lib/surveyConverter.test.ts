import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applyCoordinateOptions,
  detectPointFlags,
  parseCoordinateRows,
  parseSurveyFileText,
  projectFileName,
  serializeCoordinates,
  serializeDxf,
  serializeGsi,
  serializeSdr,
  type SurveyPoint,
} from "./surveyConverter";
import { appendPointsToDxf, parseDxfDrawing } from "./surveyDxf";

describe("survey coordinate conversion", () => {
  it("parses labeled coordinate rows and comma decimals", () => {
    const points = parseCoordinateRows([
      ["Villa 14 coordinates"],
      ["PC", "N", "E", "Z", "Description"],
      ["A1", "25,125", "100.5", "3.25", "control"],
    ]);
    assert.deepEqual(
      points.map(({ point, easting, northing, elevation }) => ({
        point,
        easting,
        northing,
        elevation,
      })),
      [{ point: "A1", easting: 100.5, northing: 25.125, elevation: 3.25 }],
    );
  });

  it("parses PO point headers and exports PO instead of PC", () => {
    const points = parseCoordinateRows([
      ["PO", "E", "N"],
      ["P7", "100.25", "200.5"],
    ]);
    assert.equal(points[0]?.point, "P7");
    assert.match(serializeCoordinates(points, false), /^PO\tE\tN/);
  });

  it("reads fixed-width SDR coordinates in northing/easting field order", () => {
    const record =
      "08TP" + "P1".padEnd(16) + "20.500".padEnd(16) + "10.250".padEnd(16) + "3.000".padEnd(16);
    const points = parseSurveyFileText(record, "sdr");
    assert.equal(points[0]?.point, "P1");
    assert.equal(points[0]?.easting, 10.25);
    assert.equal(points[0]?.northing, 20.5);
  });

  it("round-trips GSI coordinate values to millimeter precision", () => {
    const source: SurveyPoint[] = [
      {
        id: "p1",
        point: "15",
        easting: 123.456,
        northing: -54.321,
        elevation: 2.5,
        description: "",
      },
    ];
    const imported = parseSurveyFileText(serializeGsi(source, true), "gsi");
    assert.equal(imported[0]?.point, "15");
    assert.equal(imported[0]?.easting, 123.456);
    assert.equal(imported[0]?.northing, -54.321);
    assert.equal(imported[0]?.elevation, 2.5);
  });

  it("keeps alphanumeric point identifiers and reads common GSI-8 coordinate words", () => {
    const points = parseSurveyFileText("110001+0000A110 81..00+00005387 82..00-00000992", "gsi");
    assert.equal(points[0]?.point, "0000A110");
    assert.equal(points[0]?.easting, 5.387);
    assert.equal(points[0]?.northing, -0.992);
  });

  it("exports SDR coordinate records using the fixed-width point fields", () => {
    const source: SurveyPoint[] = [
      { id: "p1", point: "P1", easting: 10.25, northing: 20.5, elevation: 3, description: "" },
    ];
    const output = serializeSdr(source);
    const imported = parseSurveyFileText(output, "sdr");
    assert.equal(imported[0]?.point, "P1");
    assert.equal(imported[0]?.easting, 10.25);
    assert.equal(imported[0]?.northing, 20.5);
    assert.equal(imported[0]?.elevation, 3);
  });

  it("marks repeated coordinates and removes unsafe filename characters", () => {
    const points: SurveyPoint[] = [
      { id: "a", point: "A", easting: 1, northing: 1, elevation: null, description: "" },
      { id: "b", point: "B", easting: 1.0002, northing: 1, elevation: null, description: "" },
    ];
    assert.equal(detectPointFlags(points).a?.duplicate, true);
    assert.equal(projectFileName("Villa / 7", "xlsx"), "Villa---7.xlsx");
  });

  it("swaps and offsets axes and writes export headers/entities", () => {
    const source: SurveyPoint[] = [
      { id: "p1", point: "P1", easting: 100, northing: 200, elevation: null, description: "" },
    ];
    const changed = applyCoordinateOptions(source, { swapAxes: true, deltaE: 5, deltaN: -2 });
    assert.equal(changed[0]?.easting, 205);
    assert.equal(changed[0]?.northing, 98);
    assert.match(serializeCoordinates(changed, false), /^PO\tE\tN/);
    assert.match(serializeDxf(changed), /\r\nPOINTS\r\n/);
  });

  it("parses a base DXF drawing and appends exported points without removing original geometry", () => {
    const drawing = [
      "0",
      "SECTION",
      "2",
      "ENTITIES",
      "0",
      "LINE",
      "8",
      "WALLS",
      "10",
      "0",
      "20",
      "0",
      "11",
      "100",
      "21",
      "0",
      "0",
      "CIRCLE",
      "8",
      "DETAIL",
      "10",
      "50",
      "20",
      "30",
      "40",
      "5",
      "0",
      "ENDSEC",
      "0",
      "EOF",
    ].join("\r\n");
    const parsed = parseDxfDrawing(drawing);
    assert.equal(parsed.entities.length, 2);
    assert.deepEqual(parsed.bounds, { minX: 0, minY: 0, maxX: 100, maxY: 35 });
    const result = appendPointsToDxf(drawing, [
      { id: "new", point: "P1", easting: 25, northing: 40, elevation: 3, description: "" },
    ]);
    const reloaded = parseDxfDrawing(result);
    assert.equal(reloaded.entities.length, 4);
    assert.equal(reloaded.bounds.maxY, 40.5);
    assert.match(result, /\r\nPOINTS\r\n/);
    assert.match(result, /\r\nLABELS\r\n/);
  });

  it("recognizes polylines, arcs and drawing labels from common CAD files", () => {
    const drawing = [
      "0",
      "SECTION",
      "2",
      "ENTITIES",
      "0",
      "LWPOLYLINE",
      "8",
      "WALLS",
      "70",
      "1",
      "10",
      "0",
      "20",
      "0",
      "10",
      "10",
      "20",
      "0",
      "10",
      "10",
      "20",
      "10",
      "0",
      "ARC",
      "8",
      "DETAIL",
      "10",
      "5",
      "20",
      "5",
      "40",
      "2",
      "50",
      "0",
      "51",
      "90",
      "0",
      "TEXT",
      "8",
      "NOTES",
      "10",
      "12",
      "20",
      "13",
      "40",
      "1",
      "1",
      "Level 1",
      "0",
      "ENDSEC",
      "0",
      "EOF",
    ].join("\r\n");
    const parsed = parseDxfDrawing(drawing);
    assert.deepEqual(
      parsed.entities.map((entity) => entity.kind),
      ["polyline", "arc", "text"],
    );
    assert.equal(parsed.bounds.maxX, 12);
    assert.equal(parsed.bounds.maxY, 13);
  });

  it("adds new CAD layers to an existing layer table", () => {
    const drawing = [
      "0",
      "SECTION",
      "2",
      "TABLES",
      "0",
      "TABLE",
      "2",
      "LAYER",
      "70",
      "1",
      "0",
      "LAYER",
      "2",
      "WALLS",
      "70",
      "0",
      "62",
      "7",
      "6",
      "CONTINUOUS",
      "0",
      "ENDTAB",
      "0",
      "ENDSEC",
      "0",
      "SECTION",
      "2",
      "ENTITIES",
      "0",
      "ENDSEC",
      "0",
      "EOF",
    ].join("\r\n");
    const updated = appendPointsToDxf(drawing, [
      { id: "p1", point: "P1", easting: 10, northing: 20, elevation: null, description: "" },
    ]);
    const pairs = updated.split(/\r?\n/);
    const tableStart = pairs.findIndex(
      (line, index) => line === "0" && pairs[index + 1] === "TABLE" && pairs[index + 3] === "LAYER",
    );
    const tableEnd = pairs.findIndex(
      (line, index) => index > tableStart && line === "0" && pairs[index + 1] === "ENDTAB",
    );
    const tablePairs = pairs.slice(tableStart, tableEnd);
    assert.equal(
      tablePairs[tablePairs.findIndex((line, index) => line === "70" && index > 0) + 1],
      "3",
    );
    assert.match(updated, /\r?\nPOINT\r?\n8\r?\nPOINTS/);
  });
});
