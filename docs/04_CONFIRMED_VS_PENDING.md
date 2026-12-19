# Confirmed vs. Pending YDS 2027 Information

Do **not** invent or hardcode pending items as confirmed official facts.

## Confirmed Requirements
| Item | Confirmed Value |
|---|---|
| Event Dates | **28, 29 and 30 January 2027** |
| Team Size | **5 members per table** |
| Team Composition | **3 Lok Sabha MPs + 2 Rajya Sabha MPs** |
| Initial Table Baseline | **40 tables** (`200` seats = `120 LS + 80 RS`) — **NOT a hard cap** |
| Dynamic Scaling | Must expand smoothly beyond 40 (`60`, `80`, or arbitrary configured count) |
| Visual Aesthetic | Realistic Indian Parliament heritage rotunda — **zero neon** |
| Layout on `/register` | Full-bleed `100vw × 100dvh`, no header, no footer, brief welcome text before chamber |
| Frontend Storage Rule | No `localStorage`, `sessionStorage`, cookies, or fake persistence in this repo |

## Pending (Must Be Supplied by Organising Team / Main Developer)
- Final mandatory registration form fields & validation rules.
- Official 2027 political party roster & ideology allocations (do **not** pre-fill 2026 parties as confirmed 2027 parties).
- Registration fee, payment gateway (if any), and official deadline.
- Live backend URL, API keys, authentication, and admin dashboard.
- Official bills / legislative agenda and daily venue timings.
- Whether already-reserved tables should display team/party names publicly on hover or remain anonymous `"Reserved"`.
- Whether `40T / 60T / 80T` scale switcher buttons in the bottom-left floating bar should be **hidden from public registrants** in production and driven purely by `chamber_config` from the backend (strongly recommended for launch!).
