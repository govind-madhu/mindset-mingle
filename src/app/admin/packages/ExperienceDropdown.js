import { useState } from "react";

export default function ExperienceDropdown({ experiences, formData, setFormData, errors, setErrors }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  // Filter experiences based on search
  const filtered = experiences.filter(exp =>
    `${exp.title} ${exp.country.name} ${exp.location.name}`
      .toLowerCase()
      .includes(query.toLowerCase())
  );

  return (
    <div className="relative w-full">
      <label className="block text-sm font-medium text-gray-700">Experience *</label>

      {/* Search Input */}
      <input
        type="text"
        value={
          formData.experienceId
            ? `${experiences.find(e => e.id === formData.experienceId)?.title} - ${experiences.find(e => e.id === formData.experienceId)?.country.name}, ${experiences.find(e => e.id === formData.experienceId)?.location.name}`
            : query
        }
        onChange={(e) => {
          setQuery(e.target.value);
          setFormData({ ...formData, experienceId: "" }); // clear selection
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder="Search and select experience..."
        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
      />

      {/* Dropdown list */}
      {open && (
        <ul className="absolute z-20 w-full bg-white border border-gray-300 rounded-md mt-1 max-h-48 overflow-y-auto shadow-lg">
          {filtered.length > 0 ? (
            filtered.map((exp) => (
              <li
                key={exp.id}
                onClick={() => {
                  setFormData({ ...formData, experienceId: exp.id });
                  setQuery("");
                  setOpen(false);
                  if (errors && setErrors && errors.experienceId) {
                    setErrors({ ...errors, experienceId: undefined });
                  }
                }}
                className="px-3 py-2 cursor-pointer hover:bg-indigo-100"
              >
                {exp.title} - {exp.country.name}, {exp.location.name}
              </li>
            ))
          ) : (
            <li className="px-3 py-2 text-gray-500">No results found</li>
          )}
        </ul>
      )}
    </div>
  );
}
