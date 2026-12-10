
import fs from "fs";
import path from "path";
import matter from "gray-matter";
import yaml from "js-yaml";
import { remark } from "remark";
import remarkHtml from "remark-html";

const CONTENT_DIR = path.join(process.cwd(), "content");

export type Frontmatter = Record<string, any>;

export interface ContentItem {
  slug: string;
  data: Frontmatter;
  content: string;
}

/**
 * Mendapatkan lokasi folder koleksi.
 */
function dirPath(collection: string): string {
  return path.join(CONTENT_DIR, collection);
}

/**
 * Memastikan nama koleksi aman.
 */
function isSafeCollection(collection: string): boolean {
  return (
    typeof collection === "string" &&
    /^[a-zA-Z0-9_-]+$/.test(collection)
  );
}

/**
 * Memastikan slug aman digunakan sebagai nama file.
 * Tidak membatasi panjang secara ketat agar berita lama
 * tetap dapat dibaca sebelum proses migrasi selesai.
 */
function isSafeSlug(slug: string): boolean {
  return (
    typeof slug === "string" &&
    slug.length > 0 &&
    slug.length <= 240 &&
    /^[a-zA-Z0-9_-]+$/.test(slug)
  );
}

/**
 * Mengambil semua item dalam satu koleksi.
 *
 * Contoh:
 * getCollection("berita")
 * getCollection("struktur")
 */
export function getCollection(
  collection: string
): ContentItem[] {
  if (!isSafeCollection(collection)) {
    console.warn(
      `[Content] Nama koleksi tidak valid: ${collection}`
    );
    return [];
  }

  const dir = dirPath(collection);

  if (!fs.existsSync(dir)) {
    return [];
  }

  return fs
    .readdirSync(dir)
    .filter((filename) => {
      if (!filename.endsWith(".md")) {
        return false;
      }

      const slug = filename.replace(/\.md$/, "");

      if (!isSafeSlug(slug)) {
        console.warn(
          `[Content] Slug tidak valid: ${filename}`
        );
        return false;
      }

      return true;
    })
    .map((filename) => {
      const slug = filename.replace(/\.md$/, "");

      const filePath = path.join(dir, filename);

      const raw = fs.readFileSync(
        filePath,
        "utf-8"
      );

      const { data, content } = matter(raw);

      return {
        slug,
        data,
        content,
      };
    });
}

/**
 * Mengambil satu item berdasarkan slug.
 *
 * Contoh:
 * getItem("berita", "2026-09-10-musyawarah-kasi-pmk")
 */
export function getItem(
  collection: string,
  slug: string
): ContentItem | null {
  if (!isSafeCollection(collection) || !isSafeSlug(slug)) {
    return null;
  }

  const dir = dirPath(collection);

  const filePath = path.join(
    dir,
    `${slug}.md`
  );

  if (!fs.existsSync(filePath)) {
    return null;
  }

  const raw = fs.readFileSync(
    filePath,
    "utf-8"
  );

  const { data, content } = matter(raw);

  return {
    slug,
    data,
    content,
  };
}

/**
 * Mengambil file konfigurasi tunggal.
 *
 * Contoh:
 * getSingleton("profil.md")
 */
export function getSingleton(
  fileRelativePath: string
): ContentItem | null {
  const normalizedPath = path.normalize(fileRelativePath);

  if (
    normalizedPath.startsWith("..") ||
    path.isAbsolute(normalizedPath)
  ) {
    return null;
  }

  const filePath = path.join(
    CONTENT_DIR,
    normalizedPath
  );

  if (!fs.existsSync(filePath)) {
    return null;
  }

  const raw = fs.readFileSync(
    filePath,
    "utf-8"
  );

  const { data, content } = matter(raw);

  return {
    slug: fileRelativePath,
    data,
    content,
  };
}

/**
 * Mengubah Markdown menjadi HTML.
 */
export async function markdownToHtml(
  markdown: string
): Promise<string> {
  const result = await remark()
    .use(remarkHtml)
    .process(markdown || "");

  return result.toString();
}

/**
 * Membaca pengaturan umum desa.
 *
 * File:
 * content/settings/umum.yml
 */
export function getSettings(): Frontmatter {
  const filePath = path.join(
    CONTENT_DIR,
    "settings",
    "umum.yml"
  );

  if (!fs.existsSync(filePath)) {
    return {};
  }

  const raw = fs.readFileSync(
    filePath,
    "utf-8"
  );

  return (
    (yaml.load(raw) as Frontmatter) || {}
  );
}

/**
 * Mengurutkan koleksi berdasarkan tanggal.
 * Data terbaru ditampilkan lebih dahulu.
 */
export function sortByDateDesc(
  items: ContentItem[],
  field = "tanggal"
): ContentItem[] {
  return [...items].sort((a, b) => {
    const dateA = new Date(
      a.data[field] || 0
    ).getTime();

    const dateB = new Date(
      b.data[field] || 0
    ).getTime();

    return dateB - dateA;
  });
}

/**
 * Mengurutkan koleksi berdasarkan angka urutan.
 */
export function sortByOrder(
  items: ContentItem[],
  field = "urutan"
): ContentItem[] {
  return [...items].sort((a, b) => {
    return (
      (a.data[field] ?? 999) -
      (b.data[field] ?? 999)
    );
  });
}
