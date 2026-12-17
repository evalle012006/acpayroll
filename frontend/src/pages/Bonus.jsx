import React, { useEffect, useState, useCallback, } from "react";
import { useParams, useNavigate, useLocation, } from "react-router-dom";
import api from "../api/axiosClient";
import "../styles/Bonus.css";

const BONUS_TYPES = [
  {
    key: "bonus",
    label: "Bonus",
  },
  {
    key: "month_13",
    label: "13th Month",
  },
  {
    key: "month_14",
    label: "14th Month",
  },
  {
    key: "month_15",
    label: "15th Month",
  },
];

const toCents = (value) =>
  Math.round(
    (Number(value) || 0) * 100
  );

const money = (value) =>
  (value / 100).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const getRowTotal = (row, columns) =>
  columns.reduce(
    (total, column) =>
      total + toCents(row[column.key]),
    0
  );

const getColumnTotal = (rows, key) =>
  rows.reduce(
    (total, row) =>
      total + toCents(row[key]),
    0
  );

const getGrandTotal = (rows, columns) =>
  rows.reduce(
    (total, row) =>
      total + getRowTotal(row, columns),
    0
  );

const getReleasedColumns = (data) => {
  const releasedKeys = (
    data?.released_types || []
  ).map((item) => item.bonus_type);

  return BONUS_TYPES.filter((type) =>
    releasedKeys.includes(type.key)
  );
};

/* =========================================================
   RELEASED BONUS TABLE
========================================================= */

function ReleasedBonusTable({rows, columns, print = false,}) {
  return (
    <table
      className={
        print
          ? "admin-order-table released-bonus-print-table"
          : "bonus-table released-bonus-table"
      }
    >
      <thead>
        <tr>
          <th>No.</th>
          <th>Employee No.</th>
          <th>Employee Name</th>
          <th>Position</th>

          {columns.map((column) => (
            <th
              key={column.key}
              className="released-money-head"
            >
              {column.label}
            </th>
          ))}

          <th className="released-total-head">
            Total Released
          </th>

          {print && (
            <th>Signature Over Printed Name</th>
          )}
        </tr>
      </thead>

      <tbody>
        {rows.map((row, index) => (
          <tr key={row.staff_id}>
            <td>{index + 1}</td>
            <td>{row.employee_no || "-"}</td>
            <td className="released-employee-name">{row.fullname || "-"}</td>
            <td>{row.position || "-"}</td>

            {columns.map((column) => (
              <td
                key={column.key}
                className="released-money"
              >
                {money(
                  toCents(row[column.key])
                )}
              </td>
            ))}

            <td className="released-total-value">
              {money(
                getRowTotal(row, columns)
              )}
            </td>

            {print && (
              <td className="employee-signature-cell" />
            )}
          </tr>
        ))}

        {!rows.length && (
          <tr>
            <td
              colSpan={
                5 +
                columns.length +
                (print ? 1 : 0)
              }
              className="released-empty"
            >
              No saved bonus computations
              found.
            </td>
          </tr>
        )}
      </tbody>

      <tfoot>
        <tr className="released-grand-total">
          <td colSpan={4}>GRAND TOTAL</td>

          {columns.map((column) => (
            <td
              key={column.key}
              className="released-money"
            >
              {money(
                getColumnTotal(
                  rows,
                  column.key
                )
              )}
            </td>
          ))}

          <td className="released-total-value">
            {money(
              getGrandTotal(rows, columns)
            )}
          </td>

          {print && <td />}
        </tr>
      </tfoot>
    </table>
  );
}

/* =========================================================
   ADMINISTRATIVE ORDER PRINT TABLE
========================================================= */

const formatPrintDate = (value) => {
  if (!value) return "-";

  const date = new Date(
    `${String(value).slice(0, 10)}T00:00:00Z`
  );

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return date
    .toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "2-digit",
      timeZone: "UTC",
    })
    .replace(/\s+/g, "-");
};

const printMoney = (value) => {
  if (
    value === null ||
    value === undefined
  ) {
    return "-";
  }

  return money(toCents(value));
};

const getPrintDetailTotal = (
  rows,
  field
) => {
  if (
    rows.some(
      (row) =>
        row.print_details?.[field] == null
    )
  ) {
    return "-";
  }

  return money(
    rows.reduce(
      (total, row) =>
        total +
        toCents(
          row.print_details[field]
        ),
      0
    )
  );
};

function AdministrativeOrderTable({
  rows,
  columns,
}) {
  return (
    <>
      <table className="admin-order-table restored-admin-order-table">

        <thead>

          <tr>

            <th rowSpan={2} className="col-no">
              No.
            </th>

            <th rowSpan={2} className="col-name">
              Name of Employee

              <small>
                (Family Name, First Name Middle Name)
              </small>
            </th>

            <th rowSpan={2}>
              ID No.
            </th>

            <th rowSpan={2}>
              Designation
            </th>

            <th rowSpan={2}>
              Date of
              <br />
              Employment
            </th>

            <th rowSpan={2}>
              Date of
              <br />
              Regularization
            </th>

            <th
              colSpan={3}
              className="print-group-head"
            >
              SALARIES AND WAGES
            </th>

            <th
              colSpan={columns.length + 3}
              className="print-group-head"
            >
              BONUS AND PRIVILEGES
            </th>

          </tr>

          <tr>

            <th className="salary-head">
              Basic Salary
            </th>

            <th className="salary-head">
              De Minimis
            </th>

            <th className="salary-head">
              CURRENT
            </th>

            <th className="bonus-head">
              Divided by # of months
              <br />
              in a year
            </th>

            {columns.map((column) => (
              <th
                key={column.key}
                className="bonus-head"
              >
                {column.label}
                {column.key !== "bonus"
                  ? " Pay"
                  : ""}
              </th>
            ))}

            <th>TOTAL<br />BENEFITS</th>
            <th className="restored-signature-head">SIGNATURE OVER<br />PRINTED NAME</th>
          </tr>
        </thead>
        <tbody>

          {rows.map((row, index) => {
            const details =
              row.print_details || {};

            return (
              <tr key={row.staff_id}>
                <td>{index + 1}</td>
                <td className="restored-print-name">{row.fullname || "-"}</td>
                <td className="print-employee-detail">{row.employee_no || "-"}</td>
                <td className="print-employee-detail">{row.position || "-"}</td>
                <td className="print-employee-detail">{formatPrintDate(details.employment_date)}</td>
                <td className="print-employee-detail">{formatPrintDate(details.regularization_date)}</td>
                <td className="print-money print-salary">{printMoney(details.basic)}</td>
                <td className="print-money print-salary">{printMoney(details.ecola)}</td>
                <td className="print-money">{printMoney(details.current)}{details.mismatch ? "*" : ""}</td>
                <td className="print-divisor">{details.divided_by || 12}</td>

                {columns.map((column) => (
                  <td key={column.key} className="print-money print-benefit">{printMoney(row[column.key])}</td>
                ))}

                <td className="print-money print-total-benefit">{money(getRowTotal(row, columns))}</td>
                <td className="employee-signature-cell" />
              </tr>
            );
          })}

        </tbody>

        <tfoot>
          <tr className="restored-print-total">
            <td colSpan={6}>TOTAL</td>
            <td className="print-money">{getPrintDetailTotal(rows, "basic")}</td>
            <td className="print-money">{getPrintDetailTotal(rows, "ecola")}</td>
            <td className="print-money">{getPrintDetailTotal(rows, "current")}</td>
            <td />

            {columns.map((column) => (
              <td
                key={column.key}
                className="print-money"
              >
                {money(
                  getColumnTotal(
                    rows,
                    column.key
                  )
                )}
              </td>
            ))}

            <td className="print-money">
              {money(
                getGrandTotal(
                  rows,
                  columns
                )
              )}
            </td>
            <td />
          </tr>
        </tfoot>
      </table>

      {rows.some(
        (row) => row.print_details?.mismatch
      ) && (
        <div className="restored-print-note">
          * Current reflects saved compensation.
          Basic and ECOLA reflect salary history.
          Differences may result from manual adjustments
          or salary history changes.
        </div>
      )}

      {rows.some(
        (row) =>
          row.print_details?.history_unavailable
      ) && (
        <div className="restored-print-note">
          A dash indicates that the salary breakdown
          could not be verified from salary history.
        </div>
      )}

    </>
  );
}

/* =========================================================
   BRANCH BONUS PAGE
========================================================= */

export default function Bonus() {
  const params = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const branchCode = String(
    params.branchCode ??
    params.branchId ??
    params.id ??
    ""
  ).trim();

  const searchParams = new URLSearchParams(location.search);
  const department = searchParams.get("department") || "";
  const [selectedYear, setSelectedYear] = useState("");
  const [result, setResult] = useState(null);
  const [printChoice, setPrintChoice] = useState("all");
  const [printData, setPrintData] = useState(null);
  const [printing, setPrinting] = useState(false);
  const [printError, setPrintError] = useState("");
  const requestKey = JSON.stringify([
    branchCode,
    department,
    selectedYear,
  ]);

  /* =====================================================
     LOAD RELEASED BONUS
  ===================================================== */

  const fetchReleasedBonus = useCallback(
    async (
      year,
      includePrintDetails = false
    ) => {
      const response = await api.get(
        `/bonus-computations/branch-released/${encodeURIComponent(
          branchCode
        )}`,
        {
          params: {
            department,

            ...(year ? { year } : {}),

            ...(includePrintDetails
              ? { print: "1" }
              : {}),
          },
        }
      );

      return response.data;
    },
    [branchCode, department]
  );

  useEffect(() => {
    let active = true;
    let busy = false;

    const loadBonus = async () => {
      if (busy) return;

      busy = true;

      try {
        const data =
          await fetchReleasedBonus(
            selectedYear
          );

        if (!active) return;

        setResult({
          key: requestKey,
          data,
          error: "",
        });
      } catch (err) {
        if (!active) return;

        setResult({
          key: requestKey,
          data: null,
          error:
            err.response?.data?.message ||
            "Failed to load branch bonus.",
        });
      } finally {
        busy = false;
      }
    };

    loadBonus();

    // Refresh the release status every 30 seconds.

    const interval = setInterval(
      loadBonus,
      30000
    );

    // Refresh when returning to this page.

    window.addEventListener(
      "focus",
      loadBonus
    );

    return () => {
      active = false;

      clearInterval(interval);

      window.removeEventListener(
        "focus",
        loadBonus
      );
    };
  }, [
    fetchReleasedBonus,
    selectedYear,
    requestKey,
  ]);

  const currentResult =
    result?.key === requestKey
      ? result
      : null;

  const data = currentResult?.data;
  const rows = data?.rows || [];
  const columns = getReleasedColumns(data);
  const releasedYears = data?.released_years || [];
  const activePrintChoice =
    columns.some(
      (column) =>
        column.key === printChoice
    )
      ? printChoice
      : "all";

  /* =====================================================
     PRINT RELEASED BENEFITS
  ===================================================== */

  const handlePrint = async () => {
    if (!data?.year || printing) return;

    setPrinting(true);
    setPrintError("");

    try {
      // Check the schedule again before printing.

      const fresh =
        await fetchReleasedBonus(
          data.year,
          true
        );

      const freshColumns = getReleasedColumns(fresh);
      const printColumns =
        activePrintChoice === "all"
          ? freshColumns
          : freshColumns.filter(
              (column) =>
                column.key === activePrintChoice
            );

      setResult({
        key: requestKey,
        data: {
          ...fresh,

          rows: (fresh.rows || []).map(
            (row) => {
              const screenRow = {
                ...row,
              };

              delete screenRow.print_details;

              return screenRow;
            }
          ),
        },
        error: "",
      });

      if (
        Number(fresh.year) !==
          Number(data.year) ||
        !fresh.visible ||
        !printColumns.length ||
        !fresh.rows?.length
      ) {
        setPrintError(
          "The selected benefit is no longer available for printing."
        );

        setPrinting(false);
        return;
      }

      setPrintData({
        ...fresh,
        columns: printColumns,
      });

    } catch (err) {
      setPrintError(
        err.response?.data?.message ||
        "Failed to prepare bonus report."
      );

      setPrinting(false);
    }
  };

  useEffect(() => {
    if (!printData) return;

    const timer = setTimeout(() => {
      window.print();

      setPrintData(null);
      setPrinting(false);
    }, 100);

    return () => clearTimeout(timer);
  }, [printData]);

  /* =====================================================
     PAGE CONTENT
  ===================================================== */

  return (
    <div className="bonus-page released-bonus-page">
      <div className="bonus-header no-print">
        <div>
          <h2>Branch Bonus</h2>

          <p>
            {data?.branch
              ? `${data.branch.code} • ${data.branch.name}`
              : branchCode}

            {department
              ? ` • ${department}`
              : ""}
          </p>
        </div>
        <div className="released-bonus-controls">
          {releasedYears.length > 0 && (
            <select
              className="input"
              aria-label="Computation year"
              value={String(data?.year || "")}
              disabled={printing}
              onChange={(event) => {
                setSelectedYear(
                  event.target.value
                );

                setPrintChoice("all");
                setPrintError("");
              }}
            >
              {releasedYears.map((year) => (
                <option
                  key={year}
                  value={year}
                >
                  {year}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            className="btn-back"
            onClick={() => navigate(-1)}
          >
            ← Back
          </button>

        </div>
      </div>

      {!currentResult ? (
        <div className="released-empty no-print">
          Loading bonus computations...
        </div>
      ) : currentResult.error ? (
        <div className="released-empty no-print">
          {currentResult.error}
        </div>
      ) : !data?.visible ? (
        <div className="bonus-card released-empty no-print">
          <h3>No Active Bonus Release</h3>

          <p>
            Bonus information is currently
            unavailable.
          </p>

        </div>
      ) : (
        <>
          {/* SUMMARY CARDS */}
          <div className="released-bonus-cards no-print">
            {columns.map((column) => (
              <div
                className="released-benefit-card"
                key={column.key}
              >
                <span>
                  {column.label}
                </span>

                <strong>
                  ₱{" "}
                  {money(
                    getColumnTotal(
                      rows,
                      column.key
                    )
                  )}
                </strong>
              </div>
            ))}

            <div className="released-benefit-card released-overall-card">
              <span>Total Released</span>
              <strong>
                ₱{" "}
                {money(
                  getGrandTotal(
                    rows,
                    columns
                  )
                )}
              </strong>
            </div>
          </div>

          {/* EMPLOYEE TABLE */}
          <div className="bonus-card no-print">
            <div className="released-table-toolbar">
              <div>
                <h3>{data.year} Bonus Summary</h3>

                <small>
                  {rows.length} employee(s)
                </small>
              </div>

              <div className="released-bonus-controls">

                <select
                  className="input"
                  aria-label="Benefit to print"
                  value={activePrintChoice}
                  disabled={printing}
                  onChange={(event) =>
                    setPrintChoice(
                      event.target.value
                    )
                  }
                >
                  <option value="all">
                    All Released Benefits
                  </option>

                  {columns.map((column) => (
                    <option
                      key={column.key}
                      value={column.key}
                    >
                      {column.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  className="released-print-button"
                  disabled={
                    printing ||
                    !rows.length
                  }
                  onClick={handlePrint}
                >
                  {printing
                    ? "Preparing..."
                    : "Print"}
                </button>
              </div>
            </div>

            {printError && (
              <div className="released-print-error">
                {printError}
              </div>
            )}

            <div className="bonus-table-scroll">
              <ReleasedBonusTable
                rows={rows}
                columns={columns}
              />
            </div>
          </div>
        </>
      )}

      {/* ADMINISTRATIVE ORDER PRINT */}

      {printData && (
        <div className="print-only">
          <div className="admin-order-print">
            <div className="admin-order-company">
              <div className="admin-order-company-name">AmberCash PH Micro Lending Corp</div>

              <div className="admin-order-address">
                Don Toribio St., Josefina Drive,
                Tetuan, Zamboanga City,
                Zamboanga del Sur 7000
              </div>
            </div>

            <div className="admin-order-title-row">
              <div className="admin-order-title">ADMINISTRATIVE ORDER</div>
              <div className="admin-order-date">
                {new Date()
                  .toLocaleDateString("en-US", {
                    timeZone: "Asia/Manila",
                    month: "long",
                    day: "2-digit",
                    year: "numeric",
                  })
                  .toUpperCase()}
              </div>
            </div>

            <div className="admin-order-description">
              {printData.year} —{" "}
              {printData.columns
                .map((column) => column.label)
                .join(", ")}

            </div>
            <div className="admin-order-branch">
              Branch:{" "}
              <strong>
                {printData.branch.code}{" "}
                {printData.branch.name}
              </strong>

              {printData.department
                ? ` — ${printData.department}`
                : ""}

            </div>

            <AdministrativeOrderTable
              rows={printData.rows}
              columns={printData.columns}
            />

            <div className="admin-order-signatures">
              <div className="signature-block">
                <div className="signature-label">PREPARED BY:</div>
                <div className="signature-sgd">(SGD)</div>
                <div className="signature-name">EVELYN E. RUBIO</div>
                <div className="signature-line" />
                <div className="signature-position">SVP/CFO</div>
              </div>

              <div className="signature-block">
                <div className="signature-label">APPROVED BY:</div>
                <div className="signature-sgd">(SGD)</div>
                <div className="signature-name">AL-FARHAM E. SARABI</div>

                <div className="signature-line" />

                <div className="signature-position">President / CEO</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}