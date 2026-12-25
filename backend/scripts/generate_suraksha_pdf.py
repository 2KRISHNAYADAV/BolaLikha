"""Generate the FICTIONAL 4-page 'Suraksha Plus' insurance policy PDF.

Zero external dependencies: writes clean PDF 1.4 directly using standard
Type1 Helvetica / Helvetica-Bold fonts (WinAnsi/Latin-1 safe, uses 'Rs.').
Every page is clearly stamped FICTIONAL SAMPLE POLICY.
"""

from pathlib import Path

PAGE_WIDTH = 595   # A4 portrait in points
PAGE_HEIGHT = 842
MARGIN_X = 50


def _pdf_escape(text: str) -> str:
    safe = text.encode("latin-1", errors="replace").decode("latin-1")
    return safe.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


class _PageBuilder:
    def __init__(self, page_num: int, total_pages: int) -> None:
        self.page_num = page_num
        self.total_pages = total_pages
        self.commands: list[str] = []
        self.y = PAGE_HEIGHT - 76
        self._draw_chrome()

    def _draw_chrome(self) -> None:
        # Soft amber fictional banner at top of every page
        self.rect(0, PAGE_HEIGHT - 36, PAGE_WIDTH, 36, fill=(0.98, 0.92, 0.78))
        self.text(
            MARGIN_X,
            PAGE_HEIGHT - 23,
            "FICTIONAL SAMPLE POLICY  |  FOR TESTING & HACKATHON DEMO ONLY  |  NOT A REAL INSURER",
            size=9,
            bold=True,
            color=(0.45, 0.25, 0.02),
        )
        # Footer
        self.line(MARGIN_X, 46, PAGE_WIDTH - MARGIN_X, 46, color=(0.75, 0.78, 0.82))
        self.text(
            MARGIN_X,
            30,
            "Suraksha Plus (Fictional Policy Document - Sample Data Only)",
            size=8.5,
            color=(0.35, 0.40, 0.46),
        )
        self.text(
            PAGE_WIDTH - MARGIN_X - 58,
            30,
            f"Page {self.page_num} of {self.total_pages}",
            size=8.5,
            bold=True,
            color=(0.20, 0.25, 0.30),
        )

    def rect(
        self,
        x: float,
        y: float,
        w: float,
        h: float,
        *,
        fill: tuple[float, float, float] | None = None,
        stroke: tuple[float, float, float] | None = None,
    ) -> None:
        parts = []
        if fill:
            parts.append(f"{fill[0]:.2f} {fill[1]:.2f} {fill[2]:.2f} rg")
        if stroke:
            parts.append(f"{stroke[0]:.2f} {stroke[1]:.2f} {stroke[2]:.2f} RG 0.7 w")
        op = "B" if (fill and stroke) else ("f" if fill else "S")
        parts.append(f"{x:.1f} {y:.1f} {w:.1f} {h:.1f} re {op}")
        self.commands.append(" ".join(parts))

    def line(
        self,
        x1: float,
        y1: float,
        x2: float,
        y2: float,
        *,
        color: tuple[float, float, float] = (0.7, 0.7, 0.7),
    ) -> None:
        self.commands.append(
            f"{color[0]:.2f} {color[1]:.2f} {color[2]:.2f} RG 0.7 w {x1:.1f} {y1:.1f} m {x2:.1f} {y2:.1f} l S"
        )

    def text(
        self,
        x: float,
        y: float,
        value: str,
        *,
        size: float = 10.5,
        bold: bool = False,
        color: tuple[float, float, float] = (0.10, 0.14, 0.18),
    ) -> None:
        font = "/F2" if bold else "/F1"
        esc = _pdf_escape(value)
        self.commands.append(
            f"BT {color[0]:.2f} {color[1]:.2f} {color[2]:.2f} rg {font} {size:.1f} Tf "
            f"{x:.1f} {y:.1f} Td ({esc}) Tj ET"
        )

    def heading(self, title: str, size: float = 14) -> None:
        self.y -= 6
        self.text(MARGIN_X, self.y, title, size=size, bold=True, color=(0.06, 0.24, 0.36))
        self.y -= 6
        self.line(MARGIN_X, self.y, PAGE_WIDTH - MARGIN_X, self.y, color=(0.06, 0.24, 0.36))
        self.y -= 18

    def subheading(self, title: str) -> None:
        self.y -= 4
        self.text(MARGIN_X, self.y, title, size=11.5, bold=True, color=(0.12, 0.28, 0.40))
        self.y -= 17

    def paragraph(self, text: str, *, size: float = 10.2, line_h: float = 15, max_chars: int = 88) -> None:
        words = text.split()
        lines: list[str] = []
        current = ""
        for word in words:
            candidate = f"{current} {word}".strip()
            if len(candidate) <= max_chars:
                current = candidate
            else:
                if current:
                    lines.append(current)
                current = word
        if current:
            lines.append(current)
        for line in lines:
            self.text(MARGIN_X, self.y, line, size=size)
            self.y -= line_h
        self.y -= 6

    def bullet(self, text: str, *, size: float = 10.0, line_h: float = 14.5, max_chars: int = 84) -> None:
        words = text.split()
        lines: list[str] = []
        current = ""
        for word in words:
            candidate = f"{current} {word}".strip()
            if len(candidate) <= max_chars:
                current = candidate
            else:
                if current:
                    lines.append(current)
                current = word
        if current:
            lines.append(current)
        for idx, line in enumerate(lines):
            prefix = "- " if idx == 0 else "  "
            self.text(MARGIN_X + 8, self.y, prefix + line, size=size)
            self.y -= line_h
        self.y -= 3

    def table(self, headers: list[str], rows: list[list[str]], col_widths: list[float]) -> None:
        row_h = 22
        total_w = sum(col_widths)
        # Header
        self.rect(MARGIN_X, self.y - row_h + 6, total_w, row_h, fill=(0.08, 0.27, 0.40))
        cx = MARGIN_X
        for h_text, w in zip(headers, col_widths):
            self.text(cx + 6, self.y - 9, h_text, size=9.5, bold=True, color=(1.0, 1.0, 1.0))
            cx += w
        self.y -= row_h

        for r_idx, row in enumerate(rows):
            bg = (0.95, 0.97, 0.99) if r_idx % 2 == 0 else (1.0, 1.0, 1.0)
            self.rect(MARGIN_X, self.y - row_h + 6, total_w, row_h, fill=bg, stroke=(0.82, 0.85, 0.89))
            cx = MARGIN_X
            for cell, w in zip(row, col_widths):
                self.text(cx + 6, self.y - 9, cell, size=9.3, color=(0.12, 0.16, 0.20))
                cx += w
            self.y -= row_h
        self.y -= 12

    def build_stream(self) -> bytes:
        return "\n".join(self.commands).encode("latin-1", errors="replace")


def _write_pdf(pages: list[bytes], out_path: Path) -> None:
    objects: list[bytes] = []

    def add_obj(data: bytes) -> int:
        objects.append(data)
        return len(objects)

    catalog_id = add_obj(b"")  # placeholder 1
    pages_id = add_obj(b"")    # placeholder 2
    font_regular = add_obj(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
    font_bold = add_obj(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>")

    page_ids: list[int] = []
    for stream in pages:
        content_id = add_obj(
            f"<< /Length {len(stream)} >>\nstream\n".encode("ascii")
            + stream
            + b"\nendstream"
        )
        page_id = add_obj(
            (
                f"<< /Type /Page /Parent {pages_id} 0 R "
                f"/MediaBox [0 0 {PAGE_WIDTH} {PAGE_HEIGHT}] "
                f"/Resources << /Font << /F1 {font_regular} 0 R /F2 {font_bold} 0 R >> >> "
                f"/Contents {content_id} 0 R >>"
            ).encode("ascii")
        )
        page_ids.append(page_id)

    kids = " ".join(f"{pid} 0 R" for pid in page_ids)
    objects[pages_id - 1] = f"<< /Type /Pages /Kids [{kids}] /Count {len(page_ids)} >>".encode("ascii")
    objects[catalog_id - 1] = f"<< /Type /Catalog /Pages {pages_id} 0 R >>".encode("ascii")

    buf = bytearray(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
    offsets: list[int] = [0]
    for idx, obj in enumerate(objects, start=1):
        offsets.append(len(buf))
        buf.extend(f"{idx} 0 obj\n".encode("ascii"))
        buf.extend(obj)
        buf.extend(b"\nendobj\n")

    xref_pos = len(buf)
    buf.extend(f"xref\n0 {len(objects) + 1}\n".encode("ascii"))
    buf.extend(b"0000000000 65535 f \n")
    for off in offsets[1:]:
        buf.extend(f"{off:010d} 00000 n \n".encode("ascii"))

    buf.extend(
        (
            f"trailer\n<< /Size {len(objects) + 1} /Root {catalog_id} 0 R >>\n"
            f"startxref\n{xref_pos}\n%%EOF\n"
        ).encode("ascii")
    )
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_bytes(bytes(buf))


def generate(out_path: Path) -> None:
    total = 4

    # Page 1: Policy Schedule & Key Terms
    p1 = _PageBuilder(1, total)
    p1.text(MARGIN_X, p1.y, "BHARAT DEMO LIFE ASSURANCE (FICTIONAL)", size=11, bold=True, color=(0.30, 0.36, 0.42))
    p1.y -= 24
    p1.text(MARGIN_X, p1.y, "SURAKSHA PLUS", size=24, bold=True, color=(0.06, 0.24, 0.36))
    p1.y -= 18
    p1.text(MARGIN_X, p1.y, "Non-Linked, Participating Life Insurance Savings Plan (FICTIONAL SAMPLE)", size=11, color=(0.25, 0.30, 0.36))
    p1.y -= 24
    p1.rect(MARGIN_X, p1.y - 36, PAGE_WIDTH - 2 * MARGIN_X, 42, fill=(0.94, 0.97, 0.99), stroke=(0.65, 0.75, 0.85))
    p1.text(MARGIN_X + 12, p1.y - 12, "IMPORTANT NOTICE: This document is entirely FICTIONAL.", size=9.8, bold=True, color=(0.06, 0.24, 0.36))
    p1.text(MARGIN_X + 12, p1.y - 26, "Created for BolaLikha hackathon testing. All names, UINs, and figures are synthetic.", size=9.2, color=(0.25, 0.30, 0.36))
    p1.y -= 58

    p1.heading("1. Policy Schedule (Key Summary)")
    p1.table(
        ["Policy Field", "Details"],
        [
            ["Plan Name", "Suraksha Plus (FICTIONAL Plan)"],
            ["Policy Number", "SP-DEMO-000123 (Synthetic)"],
            ["Policyholder Name", "Ramesh Kumar (Fictional Example)"],
            ["Date of Commencement", "01 December 2026"],
            ["Annual Premium", "Rs. 50,000 per year (exclusive of applicable taxes)"],
            ["Premium Paying Term", "5 years (total 5 annual premiums = Rs. 2,50,000)"],
            ["Policy Term", "10 years (matures on 01 December 2036)"],
            ["Basic Sum Assured", "Rs. 2,50,000"],
            ["Lock-In Period", "5 completed policy years from commencement"],
            ["Policy Type", "Life Insurance Savings Plan (NOT a Bank Fixed Deposit)"],
        ],
        [185, 310],
    )
    p1.paragraph(
        "Under this plan, the policyholder agrees to pay an annual premium of Rs. 50,000 for a "
        "premium paying term of 5 years. The policy term is 10 years. The policy is a life "
        "insurance contract and is not a fixed deposit or bank savings account."
    )
    p1.paragraph(
        "Purchase of this policy is strictly voluntary. Buying Suraksha Plus is NOT compulsory "
        "to open a bank savings account, renew a fixed deposit, or obtain any bank loan."
    )

    # Page 2: Guaranteed vs Non-Guaranteed Returns
    p2 = _PageBuilder(2, total)
    p2.heading("2. Benefits and Returns (Guaranteed vs Non-Guaranteed)")
    p2.paragraph(
        "Returns under Suraksha Plus are NOT guaranteed. Only the Basic Sum Assured of "
        "Rs. 2,50,000 on death during the policy term (or upon surviving to the end of the "
        "10-year policy term with all 5 premiums paid) is guaranteed. Any annual reversionary "
        "bonus or terminal bonus is non-guaranteed and depends on the future investment "
        "performance and declared surplus of the insurer."
    )
    p2.subheading("2.1 Benefit Illustration (Assuming Rs. 50,000 Annual Premium for 5 Years)")
    p2.table(
        ["End of Year", "Total Paid", "Guaranteed Benefit", "Non-Guaranteed @4%", "Non-Guaranteed @8%"],
        [
            ["Year 1", "Rs. 50,000", "Rs. 0 (Lapse risk)", "Rs. 0", "Rs. 0"],
            ["Year 2", "Rs. 1,00,000", "Rs. 30,000 (Surr.)", "Rs. 30,000", "Rs. 30,000"],
            ["Year 3", "Rs. 1,50,000", "Rs. 52,500 (Surr.)", "Rs. 52,500", "Rs. 52,500"],
            ["Year 5", "Rs. 2,50,000", "Rs. 1,25,000 (Surr.)", "Rs. 1,25,000", "Rs. 1,25,000"],
            ["Year 10", "Rs. 2,50,000", "Rs. 2,50,000", "Rs. 2,95,000", "Rs. 3,85,000"],
        ],
        [75, 95, 115, 105, 105],
    )
    p2.paragraph(
        "DISCLOSURE: The assumed rates of return of 4% p.a. and 8% p.a. shown above are "
        "illustrative ONLY. These rates are NOT guaranteed and are not the upper or lower "
        "limits of what you might get back. There is NO guaranteed 10% or 12% annual return "
        "under Suraksha Plus. The value of your policy depends on declared bonuses, which may "
        "be zero in some years."
    )
    p2.subheading("2.2 Maturity Benefit")
    p2.bullet("On survival to completion of the 10-year policy term, provided all 5 annual premiums have been paid, the policyholder receives the Basic Sum Assured of Rs. 2,50,000 plus any vested non-guaranteed bonuses declared by the insurer.")
    p2.bullet("For example, an illustrative 8% p.a. gross investment assumption does NOT mean the policyholder earns 8% p.a. net yield after mortality and administrative charges.")
    p2.subheading("2.3 Death Benefit")
    p2.bullet("In the unfortunate event of death of the life assured while the policy is in force, the nominee receives the Basic Sum Assured of Rs. 2,50,000 (or 10 times the annual premium, whichever is higher, minus any applicable policy loan) plus vested bonuses, if any.")

    # Page 3: Lock-in, Surrender Charges & Withdrawal
    p3 = _PageBuilder(3, total)
    p3.heading("3. Lock-In Period, Surrender Value and Withdrawals")
    p3.paragraph(
        "This policy has a lock-in period of 5 completed policy years. Partial withdrawals are "
        "NOT allowed during the first 5 policy years. You cannot withdraw your full money "
        "without charges after 1 year."
    )
    p3.subheading("3.1 Guaranteed Surrender Value (GSV) Schedule")
    p3.paragraph(
        "If you choose to surrender (exit) the policy before completing the 10-year policy term, "
        "surrender charges apply and you may receive significantly less than the total premiums "
        "you paid, as shown below:"
    )
    p3.table(
        ["Policy Year of Surrender", "Surrender Value Payable", "Penalty / Loss of Premiums"],
        [
            ["Year 1 (before 2 full years)", "0% of total premiums paid (Rs. 0)", "100% forfeited (No surrender value)"],
            ["Year 2 (2 full years paid)", "30% of total premiums paid", "70% surrender charge / loss"],
            ["Year 3 (3 full years paid)", "35% of total premiums paid", "65% surrender charge / loss"],
            ["Years 4 and 5", "50% of total premiums paid", "50% surrender charge / loss"],
            ["Years 6 and 7", "60% of total premiums paid", "40% surrender charge / loss"],
            ["Years 8 and 9", "75% of total premiums paid", "25% surrender charge / loss"],
            ["Year 10 (Maturity)", "100% Basic Sum Assured + vested bonuses", "0% surrender charge"],
        ],
        [165, 180, 150],
    )
    p3.subheading("3.2 Policy Discontinuance and Lapse")
    p3.bullet("If the second year premium is not paid within the 30-day grace period, the policy lapses and acquires ZERO surrender value.")
    p3.bullet("Once at least 2 full annual premiums (Rs. 1,00,000) have been paid, stopping further premiums converts the policy into a Reduced Paid-Up policy payable only at maturity (Year 10).")
    p3.subheading("3.3 Charges Summary")
    p3.bullet("Policy administration charge: Rs. 60 per month deducted internally.")
    p3.bullet("Goods and Services Tax (GST) applies as per prevailing tax laws on insurance premiums.")
    p3.bullet("No guaranteed cash withdrawal facility exists in Year 1, Year 2, or Year 3.")

    # Page 4: Free-Look Period, Exclusions & Disclosures
    p4 = _PageBuilder(4, total)
    p4.heading("4. Free-Look Period, Conditions and Disclaimers")
    p4.subheading("4.1 30-Day Free-Look Cancellation Period")
    p4.paragraph(
        "If you disagree with any of the terms and conditions of Suraksha Plus, you have the "
        "option to return the policy document to the insurer for cancellation within 30 days "
        "from the date you receive the policy document (electronic or physical copy)."
    )
    p4.paragraph(
        "Upon valid free-look cancellation, the insurer refunds the premium paid after deducting "
        "proportionate risk premium for the period of cover, expenses incurred on medical "
        "examination (if any), and stamp duty charges."
    )
    p4.subheading("4.2 Key Exclusions and Conditions")
    p4.bullet("Suicide clause: If death occurs due to suicide within 12 months from the date of commencement or revival, only 80% of total premiums paid (or surrender value, if higher) is payable to the nominee.")
    p4.bullet("Nomination and assignment follow standard insurance contract provisions.")
    p4.bullet("Policy loans are available only after the policy acquires a surrender value (after 2 full years of premium payment), up to 70% of the surrender value at prevailing interest rates.")
    p4.subheading("4.3 What This Uploaded Document Does NOT Cover")
    p4.paragraph(
        "This 4-page sample policy schedule contains core savings, bonus, lock-in, surrender, "
        "and free-look terms only. Any riders, third-party offers, banking fee waivers, or "
        "additional health benefits are NOT included in this document unless attached as a "
        "separate signed endorsement."
    )
    p4.subheading("4.4 Fictional Test Document Notice")
    p4.paragraph(
        "Reminder: Suraksha Plus and Bharat Demo Life Assurance are fictional creations built "
        "for the BolaLikha project (Sarvam AI Year-End Hackathon 2026). Do not use this document "
        "for real financial or legal decisions."
    )

    _write_pdf([p1.build_stream(), p2.build_stream(), p3.build_stream(), p4.build_stream()], out_path)


if __name__ == "__main__":
    target = Path(__file__).resolve().parents[2] / "sample_data" / "suraksha_plus.pdf"
    generate(target)
    print(f"Generated {target} ({target.stat().st_size} bytes)")
