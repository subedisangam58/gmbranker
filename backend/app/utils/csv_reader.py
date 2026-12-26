# app/utils/csv_reader.py
import csv
from typing import List

def read_keywords_from_csv(file_path: str) -> List[str]:
    keywords = []
    with open(file_path, mode="r", encoding="utf-8") as f:
        reader = csv.reader(f)
        for row in reader:
            if row:
                keywords.append(row[0].strip())
    return keywords