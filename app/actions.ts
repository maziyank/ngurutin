'use server';

import { GoogleGenAI, Type, Schema } from "@google/genai";
import { SurveyQuestion, CategoryId } from "../types";

// Helper to generate a unique ID
const generateId = () => Math.random().toString(36).substr(2, 9);

const getCategoryPrompt = (category: CategoryId): string => {
  switch (category) {
    case 'movies':
      return "Fokus topik: Film Box Office, Aktor/Aktris Terkaya, Penghargaan Oscar, Rating Film IMDb/Rotten Tomatoes, Durasi Film, Jumlah Penonton.";
    case 'football':
      return "Fokus topik: Statistik Sepak Bola Dunia atau Liga Top Eropa. Jumlah Gol Pemain (All time/Season), Harga Transfer Pemain, Kapasitas Stadion, Ranking FIFA Negara, Jumlah Trofi Klub (UCL/League).";
    case 'basketball':
      return "Fokus topik: NBA & Basket Dunia. Poin per game (PPG), Tinggi Badan Pemain NBA, Jumlah Cincin Juara, Gaji Pemain NBA, Kapasitas Arena.";
    case 'badminton':
      return "Fokus topik: Badminton Dunia (BWF). Ranking BWF, Jumlah Gelar Juara (All England/Olimpiade/World Champ), Hadiah Uang Turnamen, Usia Atlet Legendaris.";
    case 'tennis':
      return "Fokus topik: Tenis Lapangan (ATP/WTA). Jumlah Gelar Grand Slam, Lama menjadi Ranking 1 Dunia, Ace terbanyak, Kecepatan Servis, Total Hadiah Uang.";
    case 'celebrity':
      return "Fokus topik: Pengikut Instagram/Twitter/TikTok, Kekayaan Bersih (Net Worth), Jumlah Album Terjual, Tinggi Badan Selebriti, Tahun Lahir.";
    case 'geo_indo':
      return "Fokus topik: KHUSUS INDONESIA. Luas Provinsi, Populasi Kota/Kabupaten, Tinggi Gunung di Indonesia, Panjang Sungai di Indonesia, Jumlah Pulau per Provinsi.";
    case 'geo_world':
      return "Fokus topik: Geografi Internasional. Populasi Negara, Luas Wilayah Negara, Tinggi Gedung Pencakar Langit, Panjang Sungai Dunia, Suhu Rata-rata Kota Dunia.";
    case 'history':
      return "Fokus topik: Sejarah Dunia & Indonesia. Tahun Peristiwa Penting (Perang/Kemerdekaan), Durasi Kekuasaan Kerajaan/Dinasti, Usia Tokoh Sejarah saat meninggal, Tahun Penemuan Benda.";
    case 'politics':
      return "Fokus topik: Politik Dunia. Masa Jabatan Pemimpin Negara, PDB (GDP) Negara, Indeks Korupsi, Jumlah Anggota Parlemen, Anggaran Militer Negara.";
    case 'technology':
      return "Fokus topik: Pengguna Aplikasi/Medsos, Kecepatan Internet Negara, Penjualan Smartphone, Valuasi Perusahaan Tech, Bahasa Pemrograman Populer.";
    case 'general':
    default:
      return "Fokus topik: Bebas (Makanan, Hewan, Sains, Budaya Pop, Barang Mewah, Kecepatan Hewan, dll).";
  }
};

export async function getSurveyQuestionAction(category: CategoryId, previousTopics: string[] = []): Promise<SurveyQuestion> {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing on the server");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      question: {
        type: Type.STRING,
        description: "The main question for the user (e.g., 'Urutkan negara ini berdasarkan populasi')",
      },
      context: {
        type: Type.STRING,
        description: "Context or timeline of the data (e.g., 'Berdasarkan data Worldometer 2024')",
      },
      category: {
        type: Type.STRING,
        description: "Category label matching the request",
      },
      source: {
        type: Type.STRING,
        description: "The source of the data",
      },
      items: {
        type: Type.ARRAY,
        description: "A list of 4 to 6 items to be sorted. Must be sorted in DESCENDING order (Highest to Lowest) by value initially in this JSON.",
        items: {
          type: Type.OBJECT,
          properties: {
            label: { type: Type.STRING, description: "Name of the item" },
            value: { type: Type.NUMBER, description: "The raw numerical value for sorting" },
            displayValue: { type: Type.STRING, description: "Formatted value to show in results (e.g. '270 Juta', '45%')" },
          },
          required: ["label", "value", "displayValue"],
        },
      },
    },
    required: ["question", "context", "items", "category"],
  };

  const categoryInstruction = getCategoryPrompt(category);

  const prompt = `
    Buatkan 1 pertanyaan kuis "Urutkan/Ranking" yang unik dan menarik dalam Bahasa Indonesia.
    Kategori yang dipilih: ${category.toUpperCase()}.
    ${categoryInstruction}

    Hindari topik yang sudah pernah: ${previousTopics.join(", ")}.
    Pastikan ada 4 sampai 6 item untuk diurutkan.
    
    PENTING:
    1. Output JSON harus valid.
    2. Data 'items' di dalam JSON HARUS sudah terurut dari NILAI TERTINGGI ke TERENDAH (Descending).
    3. Gunakan Bahasa Indonesia yang natural dan seru.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
        temperature: 0.8,
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");

    const data = JSON.parse(text);
    
    // Add IDs to items
    const itemsWithIds = data.items.map((item: any) => ({
      ...item,
      id: generateId(),
    }));

    return {
      id: generateId(),
      question: data.question,
      context: data.context,
      category: data.category,
      source: data.source,
      items: itemsWithIds,
    };

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("Gagal mengambil data kuis dari server.");
  }
}
