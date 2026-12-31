import csv
import io
import json
import re
from typing import List, Dict, Any, Optional, Tuple

from openpyxl import load_workbook
from fastapi import UploadFile, HTTPException

from app.config import get_settings

settings = get_settings()

# Phone normalization (ported from legacy whatsapp_automation.py)
PHONE_DIGITS_ONLY = re.compile(r'\D')


def clean_phone(phone: str) -> str:
    '''
    Clean phone number for WhatsApp Web.
    - Strip non-digits
    - 10 digits -> prepend '91' (India)
    - 12 digits starting with '91' -> keep as-is
    - Otherwise -> keep original digits
    '''
    digits = PHONE_DIGITS_ONLY.sub('', phone or '')

    if len(digits) == 10:
        return '91' + digits
    elif len(digits) == 12 and digits.startswith('91'):
        return digits
    else:
        return digits


def validate_phone(phone: str) -> bool:
    '''Check if phone number is valid for WhatsApp (at least 10 digits after cleaning).'''
    cleaned = clean_phone(phone)
    return len(cleaned) >= 10


def parse_csv_content(content: bytes) -> List[Dict[str, str]]:
    '''Parse CSV content from bytes.'''
    text = content.decode('utf-8-sig')  # Handle BOM
    reader = csv.DictReader(io.StringIO(text))
    rows = []
    for row in reader:
        # Normalize keys: strip, lower
        normalized = {k.strip().lower(): v.strip() for k, v in row.items() if v is not None}
        rows.append(normalized)
    return rows


def parse_xlsx_content(content: bytes) -> List[Dict[str, str]]:
    '''Parse XLSX content from bytes.'''
    workbook = load_workbook(io.BytesIO(content), read_only=True)
    sheet = workbook.active

    rows = []
    headers = None

    for i, row in enumerate(sheet.iter_rows(values_only=True)):
        if i == 0:
            headers = [str(cell).strip().lower() if cell is not None else f'col_{j}' for j, cell in enumerate(row)]
            continue

        row_dict = {}
        for j, cell in enumerate(row):
            if j < len(headers):
                value = str(cell).strip() if cell is not None else ''
                row_dict[headers[j]] = value
        rows.append(row_dict)

    workbook.close()
    return rows


async def parse_contacts_file(file: UploadFile) -> List[Dict[str, Any]]:
    '''
    Parse uploaded CSV or XLSX file into list of contact dicts.
    Returns list of dicts with keys: name, phone, extra_data (JSON string)
    '''
    # Check file size
    content = await file.read()
    size_mb = len(content) / (1024 * 1024)
    if size_mb > settings.MAX_UPLOAD_SIZE_MB:
        raise HTTPException(
            status_code=413,
            detail=f'File too large: {size_mb:.1f}MB (max {settings.MAX_UPLOAD_SIZE_MB}MB)'
        )

    # Determine file type and parse
    filename = file.filename or ''
    if filename.lower().endswith('.csv'):
        raw_rows = parse_csv_content(content)
    elif filename.lower().endswith('.xlsx'):
        raw_rows = parse_xlsx_content(content)
    else:
        raise HTTPException(
            status_code=400,
            detail='Unsupported file format. Use CSV or XLSX.'
        )

    if not raw_rows:
        raise HTTPException(status_code=400, detail='File is empty or has no data rows')

    # Normalize column names and find name/phone columns
    # Support flexible column mapping: name, phone, mobile, number, etc.
    name_candidates = {'name', 'full_name', 'full name', 'contact_name', 'contact name'}
    phone_candidates = {'phone', 'mobile', 'number', 'phone_number', 'phone number', 'whatsapp', 'whatsapp_number'}

    first_row_keys = set(raw_rows[0].keys())
    name_col = next((k for k in first_row_keys if k in name_candidates), None)
    phone_col = next((k for k in first_row_keys if k in phone_candidates), None)

    if not name_col:
        raise HTTPException(
            status_code=400,
            detail=f'No name column found. Expected one of: {sorted(name_candidates)}. Found columns: {sorted(first_row_keys)}'
        )
    if not phone_col:
        raise HTTPException(
            status_code=400,
            detail=f'No phone column found. Expected one of: {sorted(phone_candidates)}. Found columns: {sorted(first_row_keys)}'
        )

    # Process rows
    contacts = []
    seen_phones = set()

    for idx, row in enumerate(raw_rows):
        name = row.get(name_col, '').strip()
        phone = row.get(phone_col, '').strip()

        if not name or not phone:
            continue

        cleaned_phone = clean_phone(phone)

        if not validate_phone(phone):
            continue

        # Deduplicate by phone within this upload
        if cleaned_phone in seen_phones:
            continue
        seen_phones.add(cleaned_phone)

        # Extra columns as JSON
        extra = {k: v for k, v in row.items() if k not in (name_col, phone_col) and v}
        extra_json = json.dumps(extra, ensure_ascii=False) if extra else None

        contacts.append({
            'name': name,
            'phone': cleaned_phone,
            'extra_data': extra_json
        })

    if not contacts:
        raise HTTPException(status_code=400, detail='No valid contacts found in file')

    return contacts


def get_column_mapping_preview(file: UploadFile, max_rows: int = 5) -> Dict[str, Any]:
    '''
    Return preview of columns and first few rows for column mapping UI.
    Used by frontend to let user confirm column mapping.
    '''
    pass  # Will implement if needed for Phase 3
