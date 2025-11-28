import { CategoryId } from '@/types';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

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

const getJsonSchema = () => ({
    type: "object",
    properties: {
        question: {
            type: "string",
            description: "The main question for the user (e.g., 'Urutkan negara ini berdasarkan populasi')"
        },
        context: {
            type: "string",
            description: "Context or timeline of the data (e.g., 'Berdasarkan data Worldometer 2024')"
        },
        category: {
            type: "string",
            description: "Category label matching the request"
        },
        source: {
            type: "string",
            description: "The source of the data"
        },
        items: {
            type: "array",
            description: "A list of 4 to 6 items to be sorted. Must be sorted in DESCENDING order (Highest to Lowest) by value.",
            items: {
                type: "object",
                properties: {
                    label: { type: "string", description: "Name of the item" },
                    value: { type: "number", description: "The raw numerical value for sorting" },
                    displayValue: { type: "string", description: "Formatted value to show in results (e.g. '270 Juta', '45%')" }
                },
                required: ["label", "value", "displayValue"]
            }
        }
    },
    required: ["question", "context", "items", "category"]
});

export const generateQuestion = async (category: CategoryId, previousTopics: string[] = []) => {
    if (!process.env.OPENROUTER_API_KEY) {
        throw new Error('OpenRouter API Key is missing');
    }

    const categoryInstruction = getCategoryPrompt(category);

    const systemPrompt = `You are a quiz question generator for an Indonesian trivia game. Generate questions in Bahasa Indonesia that ask users to sort real-world statistics.

IMPORTANT RULES:
1. Output must be valid JSON matching the schema
2. Items array must be sorted in DESCENDING order (highest to lowest value)
3. Use natural, engaging Indonesian language
4. Provide 4-6 items to sort
5. Include accurate, real-world data with sources`;

    const userPrompt = `Buatkan 1 pertanyaan kuis "Urutkan/Ranking" yang unik dan menarik dalam Bahasa Indonesia.
Kategori yang dipilih: ${category.toUpperCase()}.
${categoryInstruction}

Hindari topik yang sudah pernah: ${previousTopics.join(", ")}.
Pastikan ada 4 sampai 6 item untuk diurutkan.

PENTING:
1. Output JSON harus valid.
2. Data 'items' di dalam JSON HARUS sudah terurut dari NILAI TERTINGGI ke TERENDAH (Descending).
3. Gunakan Bahasa Indonesia yang natural dan seru.

Respond with JSON only, following this schema:
${JSON.stringify(getJsonSchema(), null, 2)}`;

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
            'HTTP-Referer': process.env.SITE_URL || 'http://localhost:3000',
            'X-Title': 'SurveyRank',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            model: process.env.OPENROUTER_MODEL || 'google/gemini-2.0-flash-exp:free',
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt }
            ],
            response_format: { type: 'json_object' },
            temperature: 0.8,
        }),
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('OpenRouter API Error:', errorData);
        throw new Error(`OpenRouter API error: ${response.status}`);
    }

    const result = await response.json();
    const content = result.choices?.[0]?.message?.content;

    if (!content) {
        throw new Error('No response from AI');
    }

    const data = JSON.parse(content);

    // Validate required fields
    if (!data.question || !data.items || !Array.isArray(data.items)) {
        throw new Error('Invalid response format from AI');
    }

    const itemsWithIds = data.items.map((item: any) => ({
        ...item,
        id: generateId(),
    }));

    const questionData = {
        id: generateId(),
        question: data.question,
        context: data.context || 'Data terkini',
        category: data.category || category,
        source: data.source || 'Various sources',
        items: itemsWithIds,
    };

    return questionData;
};

export const saveQuestionToDb = async (questionData: any) => {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 60 * 60 * 1000); // 1 hour from now

    return await prisma.question.create({
        data: {
            content: JSON.stringify(questionData),
            category: questionData.category,
            activeAt: now,
            expiresAt: expiresAt,
        },
    });
};

export const getLatestActiveQuestion = async () => {
    const now = new Date();
    const question = await prisma.question.findFirst({
        where: {
            activeAt: { lte: now },
            expiresAt: { gt: now },
        },
        orderBy: {
            activeAt: 'desc',
        },
    });

    if (question) {
        return {
            ...JSON.parse(question.content),
            dbId: question.id, // Include DB ID for tracking
        };
    }
    return null;
};
