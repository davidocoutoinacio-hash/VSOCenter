import import_custom_statuses
import import_brands
import import_groups
import import_fields
import import_forms
import import_organizations
import import_users
import import_tags
import import_routing_attributes
import import_macros
import import_views
import import_triggers
import import_automations
import import_help_center


STEPS = [
    ("custom_statuses", import_custom_statuses.run),
    ("brands", import_brands.run),
    ("groups", import_groups.run),
    ("ticket_fields", import_fields.run),
    ("ticket_forms", import_forms.run),
    ("organizations", import_organizations.run),
    ("users", import_users.run),
    ("tags", import_tags.run),
    ("routing_attributes", import_routing_attributes.run),
    ("macros", import_macros.run),
    ("views", import_views.run),
    ("triggers", import_triggers.run),
    ("automations", import_automations.run),
    ("help_center", import_help_center.run),
]


def run():
    for name, fn in STEPS:
        print(f"--- importing {name} ---")
        fn()


if __name__ == "__main__":
    run()
