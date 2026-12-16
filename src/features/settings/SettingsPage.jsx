import { useEffect, useState } from "react";
import {
  PageHeader,
  Card,
  Button,
  TextField,
  SegmentedControl,
  ConfirmDialog,
  CategoryPill,
  useSettings,
  useAuth,
  useLocations,
  useToast,
  CATEGORIES,
} from "@shared";
import styles from "./settings.module.css";

const MAX_SAVED_LOCATIONS = 5;
const SUGGESTED_LABELS = ["Rumah", "Kantor", "Kampus"];

// Konfigurasi ambang peringatan ISPU + kandidat key kategori yang umum dipakai
const THRESHOLD_OPTIONS = [
  {
    value: 51,
    keys: ["sedang", "moderate"],
    fallbackLabel: "Sedang",
    thresholdText: "≥ 51",
  },
  {
    value: 101,
    keys: ["tidak_sehat", "tidak-sehat", "tidakSehat", "unhealthy"],
    fallbackLabel: "Tidak Sehat",
    thresholdText: "≥ 101",
  },
  {
    value: 201,
    keys: ["sangat_tidak_sehat", "sangat-tidak-sehat", "sangatTidakSehat", "very_unhealthy", "very-unhealthy"],
    fallbackLabel: "Sangat Tidak Sehat",
    thresholdText: "≥ 201",
  },
  {
    value: 301,
    keys: ["berbahaya", "hazardous"],
    fallbackLabel: "Berbahaya",
    thresholdText: "≥ 301",
  },
  {
    value: null,
    keys: [],
    fallbackLabel: "Mati",
    thresholdText: "Nonaktif",
  },
];

function extractLocationsList(rawLocations) {
  if (Array.isArray(rawLocations)) return rawLocations;
  if (Array.isArray(rawLocations?.locations)) return rawLocations.locations;
  if (Array.isArray(rawLocations?.items)) return rawLocations.items;
  if (Array.isArray(rawLocations?.data)) return rawLocations.data;
  return [];
}

function getLocationId(loc) {
  if (!loc || typeof loc !== "object") return String(loc ?? "");
  return loc.locationId ?? loc.id ?? loc.slug ?? loc.code ?? "";
}

function getLocationName(loc) {
  if (!loc || typeof loc !== "object") return String(loc ?? "");
  return (
    loc.name ??
    loc.label ??
    loc.title ??
    loc.kota ??
    loc.city ??
    getLocationId(loc)
  );
}

function extractCategoriesList(rawCategories) {
  if (!rawCategories) return [];
  if (Array.isArray(rawCategories)) {
    return rawCategories.map((item, idx) =>
      typeof item === "string"
        ? { key: item, id: item, label: item, index: idx }
        : {
            key: item.key ?? item.id ?? item.slug ?? String(idx),
            id: item.id ?? item.key ?? item.slug ?? String(idx),
            label: item.label ?? item.name ?? item.title ?? "",
            ...item,
          }
    );
  }
  if (typeof rawCategories === "object") {
    return Object.entries(rawCategories).map(([key, val]) => {
      if (typeof val === "string") {
        return { key, id: key, label: val };
      }
      return {
        key,
        id: val?.id ?? key,
        label: val?.label ?? val?.name ?? val?.title ?? "",
        ...(val || {}),
      };
    });
  }
  return [];
}

export default function SettingsPage() {
  const {
    defaultLocationId,
    savedLocations = [],
    theme = "system",
    alertThreshold = 101,
    update,
    reset,
  } = useSettings();
  const { user } = useAuth();
  const rawLocations = useLocations();
  const locations = extractLocationsList(rawLocations);
  const toast = useToast();

  const [labelInput, setLabelInput] = useState("");
  const [selectedLocationId, setSelectedLocationId] = useState(() =>
    getLocationId(locations[0])
  );
  const [labelError, setLabelError] = useState("");

  const [editingIndex, setEditingIndex] = useState(null);
  const [editingLabel, setEditingLabel] = useState("");
  const [editingError, setEditingError] = useState("");

  const [showConfirmReset, setShowConfirmReset] = useState(false);

  useEffect(() => {
    if (!selectedLocationId && locations.length > 0) {
      setSelectedLocationId(getLocationId(locations[0]));
    }
  }, [locations, selectedLocationId]);

  const normalizedSaved = savedLocations.slice(0, MAX_SAVED_LOCATIONS);
  const isAtMaxLocations = normalizedSaved.length >= MAX_SAVED_LOCATIONS;

  const findLocationName = (locId) => {
    const found = locations.find((item) => getLocationId(item) === locId);
    return found ? getLocationName(found) : locId || "-";
  };

  const showSavedToast = () => {
    toast?.show?.("Pengaturan disimpan.");
  };

  const validateLabel = (rawLabel, excludeIndex = null) => {
    const trimmed = rawLabel.trim();
    if (!trimmed) {
      return "Label wajib diisi. Ketik nama label seperti Rumah, Kantor, atau Kampus.";
    }
    if (trimmed.length > 20) {
      return "Label maksimal 20 karakter. Persingkat label agar tidak melebihi batas.";
    }
    const isDuplicate = normalizedSaved.some((item, idx) => {
      if (excludeIndex !== null && idx === excludeIndex) return false;
      return item.label.trim().toLowerCase() === trimmed.toLowerCase();
    });
    if (isDuplicate) {
      return "Label sudah digunakan. Gunakan nama label yang berbeda.";
    }
    return "";
  };

  const handleDefaultLocationChange = (e) => {
    const val = e.target.value;
    const nextDefault = val === "" ? null : val;
    update({ defaultLocationId: nextDefault });
    showSavedToast();
  };

  const handleAddLocation = (e) => {
    e?.preventDefault?.();
    if (isAtMaxLocations) {
      setLabelError("Maksimal 5 lokasi. Hapus salah satu untuk menambah.");
      return;
    }

    const errorMsg = validateLabel(labelInput);
    if (errorMsg) {
      setLabelError(errorMsg);
      return;
    }

    const targetLocId = selectedLocationId || getLocationId(locations[0]) || "";
    const nextList = [
      ...normalizedSaved,
      { label: labelInput.trim(), locationId: targetLocId },
    ];

    update({ savedLocations: nextList });
    setLabelInput("");
    setLabelError("");
    showSavedToast();
  };

  const handleDeleteLocation = (indexToRemove) => {
    const removedItem = normalizedSaved[indexToRemove];
    if (!removedItem) return;

    const nextList = normalizedSaved.filter((_, idx) => idx !== indexToRemove);

    update({ savedLocations: nextList });

    if (editingIndex === indexToRemove) {
      setEditingIndex(null);
      setEditingError("");
    }

    toast?.show?.(`“${removedItem.label}” dihapus.`, {
      action: {
        label: "Urungkan",
        onClick: () => {
          const restored = [...nextList];
          restored.splice(indexToRemove, 0, removedItem);
          update({ savedLocations: restored });
        },
      },
    });
  };

  const startEditLabel = (idx) => {
    setEditingIndex(idx);
    setEditingLabel(normalizedSaved[idx]?.label ?? "");
    setEditingError("");
  };

  const saveEditLabel = (idx) => {
    const errorMsg = validateLabel(editingLabel, idx);
    if (errorMsg) {
      setEditingError(errorMsg);
      return;
    }

    const nextList = normalizedSaved.map((item, i) =>
      i === idx ? { ...item, label: editingLabel.trim() } : item
    );
    update({ savedLocations: nextList });
    setEditingIndex(null);
    setEditingError("");
    showSavedToast();
  };

  const handleThemeChange = (nextTheme) => {
    update({ theme: nextTheme });
  };

  const handleThresholdChange = (nextThreshold) => {
    update({ alertThreshold: nextThreshold });
    showSavedToast();
  };

  const handleConfirmReset = () => {
    reset();
    setEditingIndex(null);
    setLabelError("");
    setEditingError("");
    setShowConfirmReset(false);
  };

  const categoryEntries = extractCategoriesList(CATEGORIES);

  return (
    <div className={styles.page}>
      <PageHeader
        title="Pengaturan"
        description="Kelola profil, lokasi tersimpan, tampilan, dan batas peringatan ISPU."
      />

      {/* 1. Profil */}
      <Card title="Profil">
        <p className={styles.check}>Informasi akun yang sedang aktif.</p>
        <dl className={styles.profileList}>
          <div>
            <dt>Nama</dt>
            <dd>{user?.name || "Pengguna"}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{user?.email || "-"}</dd>
          </div>
        </dl>
      </Card>

      {/* 2. Lokasi Default */}
      <Card title="Lokasi default">
        <p className={styles.check}>Dipakai saat Anda membuka situs ini.</p>
        <div className={styles.fieldGroup}>
          <label htmlFor="default-location-select" className={styles.label}>
            Lokasi default
          </label>
          <select
            id="default-location-select"
            value={defaultLocationId ?? ""}
            onChange={handleDefaultLocationChange}
            className={styles.select}
          >
            <option value="">Lokasi terakhir dibuka</option>
            {locations.map((loc) => {
              const id = getLocationId(loc);
              return (
                <option key={id} value={id}>
                  {getLocationName(loc)}
                </option>
              );
            })}
          </select>
        </div>
      </Card>

      {/* 3. Lokasi Tersimpan */}
      <Card title="Lokasi tersimpan">
        <p className={styles.check}>
          Simpan hingga 5 lokasi favorit untuk akses cepat di Beranda.
        </p>

        <ul className={styles.savedList}>
          {normalizedSaved.map((item, idx) => (
            <li key={`${item.locationId}-${idx}`} className={styles.savedItem}>
              {editingIndex === idx ? (
                <div className={styles.editRow}>
                  <TextField
                    label={`Ubah label ${item.label}`}
                    value={editingLabel}
                    error={editingError}
                    onChange={(e) => {
                      setEditingLabel(e.target.value);
                      if (editingError) setEditingError("");
                    }}
                  />
                  <div className={styles.inlineActions}>
                    <Button type="button" onClick={() => saveEditLabel(idx)}>
                      Simpan
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setEditingIndex(null);
                        setEditingError("");
                      }}
                    >
                      Batal
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className={styles.savedInfo}>
                    <strong>{item.label}</strong>
                    <span className={styles.mutedText}>
                      {findLocationName(item.locationId)}
                    </span>
                  </div>
                  <div className={styles.inlineActions}>
                    <Button
                      type="button"
                      variant="ghost"
                      aria-label={`Ubah ${item.label}`}
                      onClick={() => startEditLabel(idx)}
                    >
                      Ubah
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      aria-label={`Hapus ${item.label}`}
                      onClick={() => handleDeleteLocation(idx)}
                    >
                      Hapus
                    </Button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>

        <div className={styles.chipRow} aria-label="Saran label lokasi">
          <span className={styles.mutedText}>Saran label:</span>
          {SUGGESTED_LABELS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              className={styles.chip}
              disabled={isAtMaxLocations}
              onClick={() => {
                setLabelInput(suggestion);
                setLabelError("");
              }}
            >
              {suggestion}
            </button>
          ))}
        </div>

        {isAtMaxLocations ? (
          <p className={styles.limitNotice} role="status">
            Maksimal 5 lokasi. Hapus salah satu untuk menambah.
          </p>
        ) : (
          <form onSubmit={handleAddLocation} className={styles.addForm}>
            <TextField
              label="Label lokasi"
              placeholder="Contoh: Rumah, Kantor, Kampus"
              value={labelInput}
              error={labelError}
              onChange={(e) => {
                setLabelInput(e.target.value);
                if (labelError) setLabelError("");
              }}
            />

            <div className={styles.fieldGroup}>
              <label htmlFor="saved-location-select" className={styles.label}>
                Lokasi
              </label>
              <select
                id="saved-location-select"
                value={selectedLocationId}
                onChange={(e) => setSelectedLocationId(e.target.value)}
                className={styles.select}
              >
                {locations.map((loc) => {
                  const id = getLocationId(loc);
                  return (
                    <option key={id} value={id}>
                      {getLocationName(loc)}
                    </option>
                  );
                })}
              </select>
            </div>

            <Button type="submit">Tambah</Button>
          </form>
        )}
      </Card>

      {/* 4. Tampilan */}
      <Card title="Tampilan">
        <p className={styles.check}>Pilih mode tampilan antarmuka situs.</p>
        <div className={styles.fieldGroup}>
          <SegmentedControl
            aria-label="Tema aplikasi"
            options={[
              { label: "Terang", value: "light" },
              { label: "Gelap", value: "dark" },
              { label: "Ikuti sistem", value: "system" },
            ]}
            value={theme}
            onChange={handleThemeChange}
          />
        </div>
      </Card>

      {/* 5. Peringatan */}
      <Card title="Peringatan">
        <p className={styles.check}>
          Banner muncul di Beranda saat ISPU lokasi Anda mencapai batas ini.
        </p>
        <div
          className={styles.thresholdList}
          role="radiogroup"
          aria-label="Ambang peringatan ISPU"
        >
          {THRESHOLD_OPTIONS.map((opt) => {
            const matchedCat =
              opt.keys.length > 0 &&
              categoryEntries.find((c) => {
                const candidate = String(c.key ?? c.id ?? "").toLowerCase();
                return opt.keys.some((k) => k.toLowerCase() === candidate);
              });

            const pillCategory =
              matchedCat?.key ?? matchedCat?.id ?? opt.keys[0] ?? null;
            const displayCategoryLabel =
              matchedCat?.label || opt.fallbackLabel;
            const isSelected = alertThreshold === opt.value;

            return (
              <label
                key={String(opt.value)}
                className={`${styles.thresholdOption} ${
                  isSelected ? styles.thresholdActive : ""
                }`}
              >
                <input
                  type="radio"
                  name="alertThreshold"
                  checked={isSelected}
                  onChange={() => handleThresholdChange(opt.value)}
                />
                {pillCategory ? (
                  <CategoryPill category={pillCategory} label={displayCategoryLabel} />
                ) : (
                  <strong>{displayCategoryLabel}</strong>
                )}
                <span className={styles.mutedText}>{opt.thresholdText}</span>
              </label>
            );
          })}
        </div>
      </Card>

      {/* 6. Kembalikan ke awal */}
      <div className={styles.footerActions}>
        <Button
          type="button"
          variant="danger"
          onClick={() => setShowConfirmReset(true)}
        >
          Kembalikan ke awal
        </Button>
      </div>

      {showConfirmReset && (
        <ConfirmDialog
          open={showConfirmReset}
          title="Kembalikan semua pengaturan?"
          description={`${normalizedSaved.length} lokasi tersimpan akan dihapus, dan seluruh pengaturan lain akan kembali ke nilai awal.`}
          confirmLabel="Kembalikan"
          cancelLabel="Batal"
          onConfirm={handleConfirmReset}
          onCancel={() => setShowConfirmReset(false)}
        />
      )}
    </div>
  );
}