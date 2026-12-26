def normalize_categories(value):
    """Accept Google type IDs and SerpApi's single or nested category lists."""
    categories = []
    def collect(item):
        if isinstance(item, str):
            label = item.strip()
            if label and label not in categories:
                categories.append(label)
        elif isinstance(item, (list, tuple)):
            for child in item:
                collect(child)
    collect(value)
    return categories
