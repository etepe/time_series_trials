# CLAUDE.md

## Project Overview

This is an exploratory **time series feature engineering** project for financial data analysis. It focuses on computing temporal aggregation features (YTD, QTD, MTD, WTD changes) from USD/TRY (US Dollar to Turkish Lira) currency exchange rate data.

The project is experimental and notebook-based — there is no package structure, build system, or test suite.

## Repository Structure

```
time_series_trials/
├── USDTRY.csv                          # Minute-level forex data (~203K rows, semicolon-separated)
├── market_df.xlsx                      # Daily aggregated market data (Excel)
├── time_series_feature_generation.ipynb # Main notebook: feature engineering code
└── CLAUDE.md                           # This file
```

## Tech Stack

- **Language:** Python 3
- **Environment:** Jupyter Notebook
- **Core libraries:** pandas, numpy, matplotlib, seaborn

## Data Files

- **USDTRY.csv** — Minute-level exchange rate data (2018-03-28 to 2018-10-10). Columns: `Dates`, `Open`, `Close`, `High`, `Low`. Uses semicolon (`;`) as delimiter.
- **market_df.xlsx** — Daily market data with a `USDTRY Curncy` column and `Dates` column.

## What the Notebook Does

`time_series_feature_generation.ipynb` contains a single code cell that:

1. Loads the CSV and Excel data files into pandas DataFrames
2. Extracts temporal features from the date index: `year`, `quarter`, `month`, `week`, `day`
3. Computes period-opening prices: `year_open`, `quarter_open`, `month_open`, `week_open`
4. Calculates period-to-date percentage changes: `YTD_chg`, `QTD_chg`, `MTD_chg`, `WTD_chg`

## Development Workflow

There is no formal build, test, or lint pipeline. To work with this project:

1. Ensure Python 3 with `pandas`, `numpy`, `matplotlib`, and `seaborn` is available
2. Open `time_series_feature_generation.ipynb` in Jupyter
3. Update the hardcoded file paths in the notebook to point to the local data files (`USDTRY.csv` and `market_df.xlsx`)
4. Run the notebook cell

## Known Issues and Improvement Opportunities

- **Hardcoded Windows file paths** — The notebook uses absolute Windows paths (`C:/Users/FON04520/...`). These should be replaced with relative paths (e.g., `'USDTRY.csv'`).
- **No `requirements.txt`** — Dependencies are not declared anywhere.
- **No `.gitignore`** — Large data files (CSV/XLSX) are tracked in git.
- **Inefficient loop** — Period-opening prices are computed via a row-by-row `for` loop. This could be vectorized with `groupby().transform('first')`.
- **Typo** — `mask_quareter` should be `mask_quarter`.
- **Deprecated API** — `index.week` is deprecated in newer pandas; use `index.isocalendar().week`.
- **No modular code** — All logic lives in one notebook cell with no functions or classes.

## Conventions for AI Assistants

- This is an **exploratory/research** project. Keep changes minimal and practical.
- When modifying the notebook, prefer **vectorized pandas operations** over explicit loops.
- Use **relative paths** for data file references.
- If adding Python scripts, follow standard Python conventions (PEP 8, type hints where helpful).
- Do not add heavy infrastructure (CI/CD, complex build systems) unless explicitly requested — this is a lightweight analysis project.
- If creating new Python modules, add a `requirements.txt` to declare dependencies.
