
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "ajakan_titip": {
                  Row: {
                    "dibuat_pada": string,"dijawab_pada": string | null,"id": string,"pesan": string | null,"produk_id": string | null,"status": string,"toko_id": string,"umkm_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "dibuat_pada"?: string,"dijawab_pada"?: string | null,"id"?: string,"pesan"?: string | null,"produk_id"?: string | null,"status"?: string,"toko_id": string,"umkm_id": string
                  }
                  Update: {
                    "dibuat_pada"?: string,"dijawab_pada"?: string | null,"id"?: string,"pesan"?: string | null,"produk_id"?: string | null,"status"?: string,"toko_id"?: string,"umkm_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ajakan_titip_produk_id_fkey"
      columns: ["produk_id"]
isOneToOne: false
      referencedRelation: "produk"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ajakan_titip_toko_id_fkey"
      columns: ["toko_id"]
isOneToOne: false
      referencedRelation: "toko"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ajakan_titip_umkm_id_fkey"
      columns: ["umkm_id"]
isOneToOne: false
      referencedRelation: "umkm"
      referencedColumns: ["id"]
    }
                  ]
                },"kemitraan": {
                  Row: {
                    "diakhiri_oleh": string | null,"diakhiri_pada": string | null,"dibuat_pada": string,"diubah_pada": string,"id": string,"lama_titip_hari": number | null,"status": Database["public"]['Enums']["status_kemitraan"],"toko_id": string | null,"toko_mandiri_id": string | null,"umkm_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "diakhiri_oleh"?: string | null,"diakhiri_pada"?: string | null,"dibuat_pada"?: string,"diubah_pada"?: string,"id"?: string,"lama_titip_hari"?: number | null,"status"?: Database["public"]['Enums']["status_kemitraan"],"toko_id"?: string | null,"toko_mandiri_id"?: string | null,"umkm_id": string
                  }
                  Update: {
                    "diakhiri_oleh"?: string | null,"diakhiri_pada"?: string | null,"dibuat_pada"?: string,"diubah_pada"?: string,"id"?: string,"lama_titip_hari"?: number | null,"status"?: Database["public"]['Enums']["status_kemitraan"],"toko_id"?: string | null,"toko_mandiri_id"?: string | null,"umkm_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "kemitraan_diakhiri_oleh_fkey"
      columns: ["diakhiri_oleh"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kemitraan_toko_id_fkey"
      columns: ["toko_id"]
isOneToOne: false
      referencedRelation: "toko"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kemitraan_toko_mandiri_id_fkey"
      columns: ["toko_mandiri_id"]
isOneToOne: false
      referencedRelation: "toko_mandiri"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kemitraan_umkm_id_fkey"
      columns: ["umkm_id"]
isOneToOne: false
      referencedRelation: "umkm"
      referencedColumns: ["id"]
    }
                  ]
                },"kontrak": {
                  Row: {
                    "alasan_tolak": string | null,"aturan_retur": string,"berlaku_sejak": string | null,"catatan": string | null,"dibuat_pada": string,"disetujui_toko_pada": string | null,"disetujui_umkm_pada": string | null,"ditolak_oleh": string | null,"ditolak_pada": string | null,"diusulkan_oleh": string,"id": string,"jatuh_tempo_hari": number | null,"jatuh_tempo_tanggal": number | null,"jenis_jatuh_tempo": Database["public"]['Enums']["jenis_jatuh_tempo"],"kemitraan_id": string,"versi": number
                  }
                  ComputedFields: never
                  Insert: {
                    "alasan_tolak"?: string | null,"aturan_retur": string,"berlaku_sejak"?: string | null,"catatan"?: string | null,"dibuat_pada"?: string,"disetujui_toko_pada"?: string | null,"disetujui_umkm_pada"?: string | null,"ditolak_oleh"?: string | null,"ditolak_pada"?: string | null,"diusulkan_oleh": string,"id"?: string,"jatuh_tempo_hari"?: number | null,"jatuh_tempo_tanggal"?: number | null,"jenis_jatuh_tempo": Database["public"]['Enums']["jenis_jatuh_tempo"],"kemitraan_id": string,"versi": number
                  }
                  Update: {
                    "alasan_tolak"?: string | null,"aturan_retur"?: string,"berlaku_sejak"?: string | null,"catatan"?: string | null,"dibuat_pada"?: string,"disetujui_toko_pada"?: string | null,"disetujui_umkm_pada"?: string | null,"ditolak_oleh"?: string | null,"ditolak_pada"?: string | null,"diusulkan_oleh"?: string,"id"?: string,"jatuh_tempo_hari"?: number | null,"jatuh_tempo_tanggal"?: number | null,"jenis_jatuh_tempo"?: Database["public"]['Enums']["jenis_jatuh_tempo"],"kemitraan_id"?: string,"versi"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "kontrak_ditolak_oleh_fkey"
      columns: ["ditolak_oleh"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kontrak_diusulkan_oleh_fkey"
      columns: ["diusulkan_oleh"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kontrak_kemitraan_id_fkey"
      columns: ["kemitraan_id"]
isOneToOne: false
      referencedRelation: "kemitraan"
      referencedColumns: ["id"]
    }
                  ]
                },"kontrak_item": {
                  Row: {
                    "harga_jual": number,"harga_setor": number,"kontrak_id": string,"produk_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "harga_jual": number,"harga_setor": number,"kontrak_id": string,"produk_id": string
                  }
                  Update: {
                    "harga_jual"?: number,"harga_setor"?: number,"kontrak_id"?: string,"produk_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "kontrak_item_kontrak_id_fkey"
      columns: ["kontrak_id"]
isOneToOne: false
      referencedRelation: "kontrak"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kontrak_item_kontrak_id_fkey"
      columns: ["kontrak_id"]
isOneToOne: false
      referencedRelation: "kontrak_dengan_status"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kontrak_item_produk_id_fkey"
      columns: ["produk_id"]
isOneToOne: false
      referencedRelation: "produk"
      referencedColumns: ["id"]
    }
                  ]
                },"label_merintis": {
                  Row: {
                    "alasan_berakhir": string | null,"berakhir_pada": string | null,"mulai_pada": string,"umkm_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alasan_berakhir"?: string | null,"berakhir_pada"?: string | null,"mulai_pada"?: string,"umkm_id": string
                  }
                  Update: {
                    "alasan_berakhir"?: string | null,"berakhir_pada"?: string | null,"mulai_pada"?: string,"umkm_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "label_merintis_umkm_id_fkey"
      columns: ["umkm_id"]
isOneToOne: true
      referencedRelation: "umkm"
      referencedColumns: ["id"]
    }
                  ]
                },"laporan": {
                  Row: {
                    "alasan": Database["public"]['Enums']["alasan_laporan"],"catatan": string | null,"catatan_admin": string | null,"dibuat_pada": string,"ditangani_oleh": string | null,"ditangani_pada": string | null,"id": string,"pelapor_id": string,"status": Database["public"]['Enums']["status_laporan"],"terlapor_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alasan": Database["public"]['Enums']["alasan_laporan"],"catatan"?: string | null,"catatan_admin"?: string | null,"dibuat_pada"?: string,"ditangani_oleh"?: string | null,"ditangani_pada"?: string | null,"id"?: string,"pelapor_id": string,"status"?: Database["public"]['Enums']["status_laporan"],"terlapor_id": string
                  }
                  Update: {
                    "alasan"?: Database["public"]['Enums']["alasan_laporan"],"catatan"?: string | null,"catatan_admin"?: string | null,"dibuat_pada"?: string,"ditangani_oleh"?: string | null,"ditangani_pada"?: string | null,"id"?: string,"pelapor_id"?: string,"status"?: Database["public"]['Enums']["status_laporan"],"terlapor_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "laporan_ditangani_oleh_fkey"
      columns: ["ditangani_oleh"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "laporan_pelapor_id_fkey"
      columns: ["pelapor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "laporan_terlapor_id_fkey"
      columns: ["terlapor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"log_admin": {
                  Row: {
                    "admin_id": string | null,"aksi": string,"dibuat_pada": string,"id": number,"rincian": NonNullable<Json>,"sasaran": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_id"?: string | null,"aksi": string,"dibuat_pada"?: string,"id"?: never,"rincian"?: NonNullable<Json>,"sasaran"?: string | null
                  }
                  Update: {
                    "admin_id"?: string | null,"aksi"?: string,"dibuat_pada"?: string,"id"?: never,"rincian"?: NonNullable<Json>,"sasaran"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "log_admin_admin_id_fkey"
      columns: ["admin_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"nota": {
                  Row: {
                    "akurasi_m": number | null,"catatan": string | null,"dibuat_oleh": string,"dibuat_pada": string,"dihitung_pada": string,"dikonfirmasi_pada": string | null,"diubah_pada": string,"id": string,"id_permintaan": string,"jatuh_tempo": string | null,"kemitraan_id": string,"kontrak_id": string,"lokasi": unknown,"lunas_pada": string | null,"nomor": string,"status": Database["public"]['Enums']["status_nota"],"status_lokasi": Database["public"]['Enums']["status_lokasi"] | null,"total_tagihan": number,"versi_berlaku": number,"foto_nota_path": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "akurasi_m"?: number | null,"catatan"?: string | null,"dibuat_oleh": string,"dibuat_pada"?: string,"dihitung_pada"?: string,"dikonfirmasi_pada"?: string | null,"diubah_pada"?: string,"id"?: string,"id_permintaan": string,"jatuh_tempo"?: string | null,"kemitraan_id": string,"kontrak_id": string,"lokasi"?: unknown,"lunas_pada"?: string | null,"nomor": string,"status"?: Database["public"]['Enums']["status_nota"],"status_lokasi"?: Database["public"]['Enums']["status_lokasi"] | null,"total_tagihan"?: number,"versi_berlaku"?: number,"foto_nota_path"?: string | null
                  }
                  Update: {
                    "akurasi_m"?: number | null,"catatan"?: string | null,"dibuat_oleh"?: string,"dibuat_pada"?: string,"dihitung_pada"?: string,"dikonfirmasi_pada"?: string | null,"diubah_pada"?: string,"id"?: string,"id_permintaan"?: string,"jatuh_tempo"?: string | null,"kemitraan_id"?: string,"kontrak_id"?: string,"lokasi"?: unknown,"lunas_pada"?: string | null,"nomor"?: string,"status"?: Database["public"]['Enums']["status_nota"],"status_lokasi"?: Database["public"]['Enums']["status_lokasi"] | null,"total_tagihan"?: number,"versi_berlaku"?: number,"foto_nota_path"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "nota_dibuat_oleh_fkey"
      columns: ["dibuat_oleh"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "nota_kemitraan_id_fkey"
      columns: ["kemitraan_id"]
isOneToOne: false
      referencedRelation: "kemitraan"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "nota_kontrak_id_fkey"
      columns: ["kontrak_id"]
isOneToOne: false
      referencedRelation: "kontrak"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "nota_kontrak_id_fkey"
      columns: ["kontrak_id"]
isOneToOne: false
      referencedRelation: "kontrak_dengan_status"
      referencedColumns: ["id"]
    }
                  ]
                },"nota_baris": {
                  Row: {
                    "ditarik": number,"harga_jual": number,"harga_setor": number,"id": string,"laku": number,"nota_versi_id": string,"produk_id": string,"retur": number,"sisa_akhir": number,"sisa_awal": number,"subtotal": number | null,"surat_titip_item_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ditarik": number,"harga_jual": number,"harga_setor": number,"id"?: string,"laku": number,"nota_versi_id": string,"produk_id": string,"retur": number,"sisa_akhir": number,"sisa_awal": number,"subtotal"?: never,"surat_titip_item_id": string
                  }
                  Update: {
                    "ditarik"?: number,"harga_jual"?: number,"harga_setor"?: number,"id"?: string,"laku"?: number,"nota_versi_id"?: string,"produk_id"?: string,"retur"?: number,"sisa_akhir"?: number,"sisa_awal"?: number,"subtotal"?: never,"surat_titip_item_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "nota_baris_nota_versi_id_fkey"
      columns: ["nota_versi_id"]
isOneToOne: false
      referencedRelation: "nota_versi"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "nota_baris_produk_id_fkey"
      columns: ["produk_id"]
isOneToOne: false
      referencedRelation: "produk"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "nota_baris_surat_titip_item_id_fkey"
      columns: ["surat_titip_item_id"]
isOneToOne: false
      referencedRelation: "surat_titip_item"
      referencedColumns: ["id"]
    }
                  ]
                },"nota_input": {
                  Row: {
                    "ditarik": number,"nota_versi_id": string,"produk_id": string,"retur": number,"sisa_akhir": number
                  }
                  ComputedFields: never
                  Insert: {
                    "ditarik": number,"nota_versi_id": string,"produk_id": string,"retur": number,"sisa_akhir": number
                  }
                  Update: {
                    "ditarik"?: number,"nota_versi_id"?: string,"produk_id"?: string,"retur"?: number,"sisa_akhir"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "nota_input_nota_versi_id_fkey"
      columns: ["nota_versi_id"]
isOneToOne: false
      referencedRelation: "nota_versi"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "nota_input_produk_id_fkey"
      columns: ["produk_id"]
isOneToOne: false
      referencedRelation: "produk"
      referencedColumns: ["id"]
    }
                  ]
                },"nota_peristiwa": {
                  Row: {
                    "alasan": string | null,"dibuat_pada": string,"id": number,"jenis": Database["public"]['Enums']["jenis_peristiwa_nota"],"nota_id": string,"pelaku_id": string | null,"versi": number,"via_tautan": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "alasan"?: string | null,"dibuat_pada"?: string,"id"?: never,"jenis": Database["public"]['Enums']["jenis_peristiwa_nota"],"nota_id": string,"pelaku_id"?: string | null,"versi": number,"via_tautan"?: boolean
                  }
                  Update: {
                    "alasan"?: string | null,"dibuat_pada"?: string,"id"?: never,"jenis"?: Database["public"]['Enums']["jenis_peristiwa_nota"],"nota_id"?: string,"pelaku_id"?: string | null,"versi"?: number,"via_tautan"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "nota_peristiwa_nota_id_fkey"
      columns: ["nota_id"]
isOneToOne: false
      referencedRelation: "nota"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "nota_peristiwa_pelaku_id_fkey"
      columns: ["pelaku_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"nota_tautan": {
                  Row: {
                    "dibuat_pada": string,"dicabut_pada": string | null,"id": string,"kedaluwarsa_pada": string,"nota_id": string,"percobaan_gagal": number,"token_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "dibuat_pada"?: string,"dicabut_pada"?: string | null,"id"?: string,"kedaluwarsa_pada": string,"nota_id": string,"percobaan_gagal"?: number,"token_hash": string
                  }
                  Update: {
                    "dibuat_pada"?: string,"dicabut_pada"?: string | null,"id"?: string,"kedaluwarsa_pada"?: string,"nota_id"?: string,"percobaan_gagal"?: number,"token_hash"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "nota_tautan_nota_id_fkey"
      columns: ["nota_id"]
isOneToOne: false
      referencedRelation: "nota"
      referencedColumns: ["id"]
    }
                  ]
                },"nota_versi": {
                  Row: {
                    "alasan_revisi": string | null,"dibuat_oleh": string,"dibuat_pada": string,"id": string,"nota_id": string,"total_tagihan": number,"versi": number
                  }
                  ComputedFields: never
                  Insert: {
                    "alasan_revisi"?: string | null,"dibuat_oleh": string,"dibuat_pada"?: string,"id"?: string,"nota_id": string,"total_tagihan": number,"versi": number
                  }
                  Update: {
                    "alasan_revisi"?: string | null,"dibuat_oleh"?: string,"dibuat_pada"?: string,"id"?: string,"nota_id"?: string,"total_tagihan"?: number,"versi"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "nota_versi_dibuat_oleh_fkey"
      columns: ["dibuat_oleh"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "nota_versi_nota_id_fkey"
      columns: ["nota_id"]
isOneToOne: false
      referencedRelation: "nota"
      referencedColumns: ["id"]
    }
                  ]
                },"notifikasi": {
                  Row: {
                    "dibaca_pada": string | null,"dibuat_pada": string,"id": number,"isi": string | null,"jenis": string,"judul": string,"penerima_id": string,"tautan": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "dibaca_pada"?: string | null,"dibuat_pada"?: string,"id"?: never,"isi"?: string | null,"jenis": string,"judul": string,"penerima_id": string,"tautan"?: string | null
                  }
                  Update: {
                    "dibaca_pada"?: string | null,"dibuat_pada"?: string,"id"?: never,"isi"?: string | null,"jenis"?: string,"judul"?: string,"penerima_id"?: string,"tautan"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifikasi_penerima_id_fkey"
      columns: ["penerima_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"pembayaran": {
                  Row: {
                    "bukti_path": string | null,"catatan": string | null,"ditandai_oleh": string | null,"ditandai_pada": string,"ditanggapi_pada": string | null,"id": string,"jumlah": number,"metode": Database["public"]['Enums']["metode_bayar"],"nota_id": string,"status": Database["public"]['Enums']["status_pembayaran"],"via_tautan": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "bukti_path"?: string | null,"catatan"?: string | null,"ditandai_oleh"?: string | null,"ditandai_pada"?: string,"ditanggapi_pada"?: string | null,"id"?: string,"jumlah": number,"metode": Database["public"]['Enums']["metode_bayar"],"nota_id": string,"status"?: Database["public"]['Enums']["status_pembayaran"],"via_tautan"?: boolean
                  }
                  Update: {
                    "bukti_path"?: string | null,"catatan"?: string | null,"ditandai_oleh"?: string | null,"ditandai_pada"?: string,"ditanggapi_pada"?: string | null,"id"?: string,"jumlah"?: number,"metode"?: Database["public"]['Enums']["metode_bayar"],"nota_id"?: string,"status"?: Database["public"]['Enums']["status_pembayaran"],"via_tautan"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "pembayaran_ditandai_oleh_fkey"
      columns: ["ditandai_oleh"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pembayaran_nota_id_fkey"
      columns: ["nota_id"]
isOneToOne: false
      referencedRelation: "nota"
      referencedColumns: ["id"]
    }
                  ]
                },"pengeluaran": {
                  Row: {
                    "catatan": string | null,"dibuat_pada": string,"id": string,"jumlah": number,"kategori": string,"pemilik_id": string,"tanggal": string
                  }
                  ComputedFields: never
                  Insert: {
                    "catatan"?: string | null,"dibuat_pada"?: string,"id"?: string,"jumlah": number,"kategori": string,"pemilik_id"?: string,"tanggal"?: string
                  }
                  Update: {
                    "catatan"?: string | null,"dibuat_pada"?: string,"id"?: string,"jumlah"?: number,"kategori"?: string,"pemilik_id"?: string,"tanggal"?: string
                  }
                  Relationships: []
                },"pola_nota": {
                  Row: {
                    "diubah_pada": string,"pola": Json,"toko_mandiri_id": string,"umkm_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "diubah_pada"?: string,"pola"?: Json,"toko_mandiri_id": string,"umkm_id"?: string
                  }
                  Update: {
                    "diubah_pada"?: string,"pola"?: Json,"toko_mandiri_id"?: string,"umkm_id"?: string
                  }
                  Relationships: []
                },"baca_nota_log": {
                  Row: {
                    "berhasil": boolean,"dibuat_pada": string,"id": number,"umkm_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "berhasil"?: boolean,"dibuat_pada"?: string,"id"?: number,"umkm_id"?: string
                  }
                  Update: {
                    "berhasil"?: boolean,"dibuat_pada"?: string,"id"?: number,"umkm_id"?: string
                  }
                  Relationships: []
                },"pengaturan": {
                  Row: {
                    "diubah_oleh": string | null,"diubah_pada": string,"keterangan": string,"kunci": string,"nilai": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "diubah_oleh"?: string | null,"diubah_pada"?: string,"keterangan": string,"kunci": string,"nilai": NonNullable<Json>
                  }
                  Update: {
                    "diubah_oleh"?: string | null,"diubah_pada"?: string,"keterangan"?: string,"kunci"?: string,"nilai"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "pengaturan_diubah_oleh_fkey"
      columns: ["diubah_oleh"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"percakapan_bantuan": {
                  Row: {
                    "dibuat_pada": string,"diubah_pada": string,"id": string,"pengguna_id": string,"selesai_pada": string | null,"status": string,"topik": string
                  }
                  ComputedFields: never
                  Insert: {
                    "dibuat_pada"?: string,"diubah_pada"?: string,"id"?: string,"pengguna_id": string,"selesai_pada"?: string | null,"status"?: string,"topik": string
                  }
                  Update: {
                    "dibuat_pada"?: string,"diubah_pada"?: string,"id"?: string,"pengguna_id"?: string,"selesai_pada"?: string | null,"status"?: string,"topik"?: string
                  }
                  Relationships: []
                },"pesan_bantuan": {
                  Row: {
                    "dari_admin": boolean,"dibaca_pada": string | null,"dibuat_pada": string,"id": string,"isi": string,"lampiran_jenis": string | null,"lampiran_path": string | null,"pengguna_id": string,"pengirim_id": string | null,"percakapan_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "dari_admin"?: boolean,"dibaca_pada"?: string | null,"dibuat_pada"?: string,"id"?: string,"isi"?: string,"lampiran_jenis"?: string | null,"lampiran_path"?: string | null,"pengguna_id": string,"pengirim_id"?: string | null,"percakapan_id": string
                  }
                  Update: {
                    "dari_admin"?: boolean,"dibaca_pada"?: string | null,"dibuat_pada"?: string,"id"?: string,"isi"?: string,"lampiran_jenis"?: string | null,"lampiran_path"?: string | null,"pengguna_id"?: string,"pengirim_id"?: string | null,"percakapan_id"?: string
                  }
                  Relationships: []
                },"pesan": {
                  Row: {
                    "dibuat_pada": string,"id": number,"isi": string,"kemitraan_id": string,"pengirim_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "dibuat_pada"?: string,"id"?: never,"isi": string,"kemitraan_id": string,"pengirim_id"?: string
                  }
                  Update: {
                    "dibuat_pada"?: string,"id"?: never,"isi"?: string,"kemitraan_id"?: string,"pengirim_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pesan_kemitraan_id_fkey"
      columns: ["kemitraan_id"]
isOneToOne: false
      referencedRelation: "kemitraan"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pesan_pengirim_id_fkey"
      columns: ["pengirim_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"produk": {
                  Row: {
                    "aktif": boolean,"deskripsi": string | null,"dibuat_pada": string,"diubah_pada": string,"foto_path": string | null,"harga_jual": number,"harga_setor_standar": number,"id": string,"kategori": Database["public"]['Enums']["kategori_produk"],"masa_simpan_hari": number,"nama": string,"no_pirt": string | null,"satuan": string,"sertifikat_halal": string | null,"umkm_id": string,"foto_paths": string[]
                  }
                  ComputedFields: never
                  Insert: {
                    "aktif"?: boolean,"deskripsi"?: string | null,"dibuat_pada"?: string,"diubah_pada"?: string,"foto_path"?: string | null,"harga_jual": number,"harga_setor_standar": number,"id"?: string,"kategori": Database["public"]['Enums']["kategori_produk"],"masa_simpan_hari": number,"nama": string,"no_pirt"?: string | null,"satuan"?: string,"sertifikat_halal"?: string | null,"umkm_id"?: string,"foto_paths"?: string[]
                  }
                  Update: {
                    "aktif"?: boolean,"deskripsi"?: string | null,"dibuat_pada"?: string,"diubah_pada"?: string,"foto_path"?: string | null,"harga_jual"?: number,"harga_setor_standar"?: number,"id"?: string,"kategori"?: Database["public"]['Enums']["kategori_produk"],"masa_simpan_hari"?: number,"nama"?: string,"no_pirt"?: string | null,"satuan"?: string,"sertifikat_halal"?: string | null,"umkm_id"?: string,"foto_paths"?: string[]
                  }
                  Relationships: [
                    {
      foreignKeyName: "produk_umkm_id_fkey"
      columns: ["umkm_id"]
isOneToOne: false
      referencedRelation: "umkm"
      referencedColumns: ["id"]
    }
                  ]
                },"produk_biaya": {
                  Row: {
                    "diubah_pada": string,"modal": number,"produk_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "diubah_pada"?: string,"modal": number,"produk_id": string
                  }
                  Update: {
                    "diubah_pada"?: string,"modal"?: number,"produk_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "produk_biaya_produk_id_fkey"
      columns: ["produk_id"]
isOneToOne: true
      referencedRelation: "produk"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "dibuat_pada": string,"diubah_pada": string,"id": string,"is_admin": boolean,"is_demo": boolean,"nama": string,"no_wa": string | null,"peran": Database["public"]['Enums']["peran_pengguna"] | null
                  }
                  ComputedFields: never
                  Insert: {
                    "dibuat_pada"?: string,"diubah_pada"?: string,"id": string,"is_admin"?: boolean,"is_demo"?: boolean,"nama": string,"no_wa"?: string | null,"peran"?: Database["public"]['Enums']["peran_pengguna"] | null
                  }
                  Update: {
                    "dibuat_pada"?: string,"diubah_pada"?: string,"id"?: string,"is_admin"?: boolean,"is_demo"?: boolean,"nama"?: string,"no_wa"?: string | null,"peran"?: Database["public"]['Enums']["peran_pengguna"] | null
                  }
                  Relationships: [
                    
                  ]
                },"surat_titip": {
                  Row: {
                    "akurasi_m": number | null,"catatan": string | null,"diantar_pada": string,"dibuat_oleh": string,"dibuat_pada": string,"id": string,"id_permintaan": string,"kemitraan_id": string,"kontrak_id": string,"lokasi": unknown,"status_lokasi": Database["public"]['Enums']["status_lokasi"] | null
                  }
                  ComputedFields: never
                  Insert: {
                    "akurasi_m"?: number | null,"catatan"?: string | null,"diantar_pada"?: string,"dibuat_oleh": string,"dibuat_pada"?: string,"id"?: string,"id_permintaan": string,"kemitraan_id": string,"kontrak_id": string,"lokasi"?: unknown,"status_lokasi"?: Database["public"]['Enums']["status_lokasi"] | null
                  }
                  Update: {
                    "akurasi_m"?: number | null,"catatan"?: string | null,"diantar_pada"?: string,"dibuat_oleh"?: string,"dibuat_pada"?: string,"id"?: string,"id_permintaan"?: string,"kemitraan_id"?: string,"kontrak_id"?: string,"lokasi"?: unknown,"status_lokasi"?: Database["public"]['Enums']["status_lokasi"] | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "surat_titip_dibuat_oleh_fkey"
      columns: ["dibuat_oleh"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "surat_titip_kemitraan_id_fkey"
      columns: ["kemitraan_id"]
isOneToOne: false
      referencedRelation: "kemitraan"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "surat_titip_kontrak_id_fkey"
      columns: ["kontrak_id"]
isOneToOne: false
      referencedRelation: "kontrak"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "surat_titip_kontrak_id_fkey"
      columns: ["kontrak_id"]
isOneToOne: false
      referencedRelation: "kontrak_dengan_status"
      referencedColumns: ["id"]
    }
                  ]
                },"surat_titip_item": {
                  Row: {
                    "harga_jual": number,"harga_setor": number,"id": string,"jumlah": number,"kedaluwarsa": string,"produk_id": string,"sisa": number,"surat_titip_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "harga_jual": number,"harga_setor": number,"id"?: string,"jumlah": number,"kedaluwarsa": string,"produk_id": string,"sisa": number,"surat_titip_id": string
                  }
                  Update: {
                    "harga_jual"?: number,"harga_setor"?: number,"id"?: string,"jumlah"?: number,"kedaluwarsa"?: string,"produk_id"?: string,"sisa"?: number,"surat_titip_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "surat_titip_item_produk_id_fkey"
      columns: ["produk_id"]
isOneToOne: false
      referencedRelation: "produk"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "surat_titip_item_surat_titip_id_fkey"
      columns: ["surat_titip_id"]
isOneToOne: false
      referencedRelation: "surat_titip"
      referencedColumns: ["id"]
    }
                  ]
                },"toko": {
                  Row: {
                    "alamat": string,"aturan_retur": string | null,"deskripsi": string | null,"dibuat_pada": string,"diubah_pada": string,"foto_depan_path": string | null,"id": string,"jadwal_setor": Database["public"]['Enums']["jadwal_setor"] | null,"jam_buka": string | null,"jenis": Database["public"]['Enums']["jenis_toko"],"kapasitas_rak": Database["public"]['Enums']["kapasitas_rak"] | null,"kategori_diterima": (Database["public"]['Enums']["kategori_produk"])[],"kelurahan": string | null,"keterangan_lokasi": string | null,"komisi_persen": number | null,"kota": string,"lokasi": unknown,"lokasi_diubah_pada": string,"lokasi_terverifikasi": boolean,"menerima_titipan": boolean,"nama": string,"terverifikasi_pada": string | null,"tipe_pengunjung": (string)[],"hari_buka": number[],"foto_paths": string[]
                  }
                  ComputedFields: never
                  Insert: {
                    "alamat": string,"aturan_retur"?: string | null,"deskripsi"?: string | null,"dibuat_pada"?: string,"diubah_pada"?: string,"foto_depan_path"?: string | null,"id"?: string,"jadwal_setor"?: Database["public"]['Enums']["jadwal_setor"] | null,"jam_buka"?: string | null,"jenis": Database["public"]['Enums']["jenis_toko"],"kapasitas_rak"?: Database["public"]['Enums']["kapasitas_rak"] | null,"kategori_diterima"?: (Database["public"]['Enums']["kategori_produk"])[],"kelurahan"?: string | null,"keterangan_lokasi"?: string | null,"komisi_persen"?: number | null,"kota": string,"lokasi": unknown,"lokasi_diubah_pada"?: string,"lokasi_terverifikasi"?: boolean,"menerima_titipan"?: boolean,"nama": string,"terverifikasi_pada"?: string | null,"tipe_pengunjung"?: (string)[],"hari_buka"?: number[],"foto_paths"?: string[]
                  }
                  Update: {
                    "alamat"?: string,"aturan_retur"?: string | null,"deskripsi"?: string | null,"dibuat_pada"?: string,"diubah_pada"?: string,"foto_depan_path"?: string | null,"id"?: string,"jadwal_setor"?: Database["public"]['Enums']["jadwal_setor"] | null,"jam_buka"?: string | null,"jenis"?: Database["public"]['Enums']["jenis_toko"],"kapasitas_rak"?: Database["public"]['Enums']["kapasitas_rak"] | null,"kategori_diterima"?: (Database["public"]['Enums']["kategori_produk"])[],"kelurahan"?: string | null,"keterangan_lokasi"?: string | null,"komisi_persen"?: number | null,"kota"?: string,"lokasi"?: unknown,"lokasi_diubah_pada"?: string,"lokasi_terverifikasi"?: boolean,"menerima_titipan"?: boolean,"nama"?: string,"terverifikasi_pada"?: string | null,"tipe_pengunjung"?: (string)[],"hari_buka"?: number[],"foto_paths"?: string[]
                  }
                  Relationships: [
                    {
      foreignKeyName: "toko_id_fkey"
      columns: ["id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"toko_mandiri": {
                  Row: {
                    "alamat": string | null,"catatan": string | null,"dibuat_pada": string,"diklaim_toko_id": string | null,"diubah_pada": string,"id": string,"lokasi": unknown,"nama": string,"nama_pemilik": string | null,"no_wa": string | null,"umkm_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alamat"?: string | null,"catatan"?: string | null,"dibuat_pada"?: string,"diklaim_toko_id"?: string | null,"diubah_pada"?: string,"id"?: string,"lokasi"?: unknown,"nama": string,"nama_pemilik"?: string | null,"no_wa"?: string | null,"umkm_id"?: string
                  }
                  Update: {
                    "alamat"?: string | null,"catatan"?: string | null,"dibuat_pada"?: string,"diklaim_toko_id"?: string | null,"diubah_pada"?: string,"id"?: string,"lokasi"?: unknown,"nama"?: string,"nama_pemilik"?: string | null,"no_wa"?: string | null,"umkm_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "toko_mandiri_diklaim_toko_id_fkey"
      columns: ["diklaim_toko_id"]
isOneToOne: false
      referencedRelation: "toko"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "toko_mandiri_umkm_id_fkey"
      columns: ["umkm_id"]
isOneToOne: false
      referencedRelation: "umkm"
      referencedColumns: ["id"]
    }
                  ]
                },"umkm": {
                  Row: {
                    "deskripsi": string | null,"dibuat_pada": string,"diubah_pada": string,"foto_path": string | null,"id": string,"kecamatan": string | null,"kelurahan": string,"kota": string,"lama_usaha": Database["public"]['Enums']["lama_usaha"] | null,"nama_usaha": string,"terverifikasi_pada": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "deskripsi"?: string | null,"dibuat_pada"?: string,"diubah_pada"?: string,"foto_path"?: string | null,"id"?: string,"kecamatan"?: string | null,"kelurahan": string,"kota": string,"lama_usaha"?: Database["public"]['Enums']["lama_usaha"] | null,"nama_usaha": string,"terverifikasi_pada"?: string | null
                  }
                  Update: {
                    "deskripsi"?: string | null,"dibuat_pada"?: string,"diubah_pada"?: string,"foto_path"?: string | null,"id"?: string,"kecamatan"?: string | null,"kelurahan"?: string,"kota"?: string,"lama_usaha"?: Database["public"]['Enums']["lama_usaha"],"nama_usaha"?: string,"terverifikasi_pada"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "umkm_id_fkey"
      columns: ["id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"umkm_privat": {
                  Row: {
                    "alamat": string | null,"diubah_pada": string,"lokasi": unknown,"rentang_omzet": Database["public"]['Enums']["rentang_omzet"] | null,"umkm_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alamat"?: string | null,"diubah_pada"?: string,"lokasi"?: unknown,"rentang_omzet": Database["public"]['Enums']["rentang_omzet"] | null,"umkm_id"?: string
                  }
                  Update: {
                    "alamat"?: string | null,"diubah_pada"?: string,"lokasi"?: unknown,"rentang_omzet"?: Database["public"]['Enums']["rentang_omzet"],"umkm_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "umkm_privat_umkm_id_fkey"
      columns: ["umkm_id"]
isOneToOne: true
      referencedRelation: "umkm"
      referencedColumns: ["id"]
    }
                  ]
                },"verifikasi_akun": {
                  Row: {
                    "alamat": string,"alasan_tolak": string | null,"diajukan_pada": string,"diputuskan_oleh": string | null,"diputuskan_pada": string | null,"id": string,"ktp_path": string | null,"nama_ktp": string | null,"nik": string | null,"no_wa": string,"pengguna_id": string,"status": Database["public"]['Enums']["status_verifikasi"]
                  }
                  ComputedFields: never
                  Insert: {
                    "alamat": string,"alasan_tolak"?: string | null,"diajukan_pada"?: string,"diputuskan_oleh"?: string | null,"diputuskan_pada"?: string | null,"id"?: string,"ktp_path"?: string | null,"nama_ktp"?: string | null,"nik"?: string | null,"no_wa": string,"pengguna_id": string,"status"?: Database["public"]['Enums']["status_verifikasi"]
                  }
                  Update: {
                    "alamat"?: string,"alasan_tolak"?: string | null,"diajukan_pada"?: string,"diputuskan_oleh"?: string | null,"diputuskan_pada"?: string | null,"id"?: string,"ktp_path"?: string | null,"nama_ktp"?: string | null,"nik"?: string | null,"no_wa"?: string,"pengguna_id"?: string,"status"?: Database["public"]['Enums']["status_verifikasi"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "verifikasi_akun_diputuskan_oleh_fkey"
      columns: ["diputuskan_oleh"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "verifikasi_akun_pengguna_id_fkey"
      columns: ["pengguna_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "kontrak_dengan_status": {
                  Row: {
                    "alasan_tolak": string | null,"aturan_retur": string,"berlaku_sejak": string | null,"catatan": string | null,"dibuat_pada": string,"disetujui_toko_pada": string | null,"disetujui_umkm_pada": string | null,"ditolak_oleh": string | null,"ditolak_pada": string | null,"diusulkan_oleh": string,"id": string,"jatuh_tempo_hari": number | null,"jatuh_tempo_tanggal": number | null,"jenis_jatuh_tempo": Database["public"]['Enums']["jenis_jatuh_tempo"],"kemitraan_id": string,"status_versi": string | null,"versi": number
                  }
                  ComputedFields: never
                  Insert: {
                           "alasan_tolak"?: string | null,"aturan_retur"?: string | null,"berlaku_sejak"?: string | null,"catatan"?: string | null,"dibuat_pada"?: string | null,"disetujui_toko_pada"?: string | null,"disetujui_umkm_pada"?: string | null,"ditolak_oleh"?: string | null,"ditolak_pada"?: string | null,"diusulkan_oleh"?: string | null,"id"?: string | null,"jatuh_tempo_hari"?: number | null,"jatuh_tempo_tanggal"?: number | null,"jenis_jatuh_tempo"?: Database["public"]['Enums']["jenis_jatuh_tempo"] | null,"kemitraan_id"?: string | null,"status_versi"?: never,"versi"?: number | null
                         }
                        Update: {
                           "alasan_tolak"?: string | null,"aturan_retur"?: string | null,"berlaku_sejak"?: string | null,"catatan"?: string | null,"dibuat_pada"?: string | null,"disetujui_toko_pada"?: string | null,"disetujui_umkm_pada"?: string | null,"ditolak_oleh"?: string | null,"ditolak_pada"?: string | null,"diusulkan_oleh"?: string | null,"id"?: string | null,"jatuh_tempo_hari"?: number | null,"jatuh_tempo_tanggal"?: number | null,"jenis_jatuh_tempo"?: Database["public"]['Enums']["jenis_jatuh_tempo"] | null,"kemitraan_id"?: string | null,"status_versi"?: never,"versi"?: number | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "kontrak_ditolak_oleh_fkey"
      columns: ["ditolak_oleh"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kontrak_diusulkan_oleh_fkey"
      columns: ["diusulkan_oleh"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kontrak_kemitraan_id_fkey"
      columns: ["kemitraan_id"]
isOneToOne: false
      referencedRelation: "kemitraan"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "nomor_wa":
{ Args: { "p_pengguna": string }; Returns: string
                           },
"kirim_titipan":
{ Args: { "p_akurasi": number | null,"p_catatan": string | null,"p_hari_bayar"?: number,"p_id_permintaan": string,"p_item": Json,"p_jadwal_bayar"?: string,"p_lama_titip"?: number,"p_lat": number | null,"p_lng": number | null,"p_toko_id": string }; Returns: string
                           },
"tambah_toko_mandiri":
{ Args: { "p_alamat"?: string,"p_catatan_toko"?: string,"p_lama_titip"?: number,"p_lat"?: number,"p_lng"?: number,"p_nama": string,"p_nama_pemilik"?: string,"p_no_wa"?: string }; Returns: string
                           },
"mulai_percakapan_bantuan":
{ Args: { "p_isi": string,"p_lampiran_jenis"?: string,"p_lampiran_path"?: string,"p_topik": string }; Returns: string
                           },
"kirim_pesan_bantuan":
{ Args: { "p_isi": string,"p_lampiran_jenis"?: string,"p_lampiran_path"?: string,"p_percakapan_id": string }; Returns: string
                           },
"balas_pesan_bantuan":
{ Args: { "p_isi": string,"p_lampiran_jenis"?: string,"p_lampiran_path"?: string,"p_percakapan_id": string }; Returns: string
                           },
"selesaikan_percakapan_bantuan":
{ Args: { "p_percakapan_id": string }; Returns: undefined
                           },
"baca_pesan_bantuan":
{ Args: { "p_percakapan_id": string }; Returns: undefined
                           },
"antar_toko_mandiri":
{ Args: { "p_akurasi": number | null,"p_catatan": string | null,"p_id_permintaan": string,"p_item": Json,"p_kemitraan_id": string,"p_lat": number | null,"p_lng": number | null }; Returns: string
                           },
"terima_titipan":
{ Args: { "p_kemitraan_id": string }; Returns: undefined
                           },
"tolak_titipan":
{ Args: { "p_alasan"?: string,"p_kemitraan_id": string }; Returns: undefined
                           },
"catat_kunjungan":
{ Args: { "p_akurasi": number | null,"p_catatan": string | null,"p_foto_nota"?: string,"p_hitung": Json,"p_id_permintaan": string,"p_isi_ulang": Json,"p_kemitraan_id": string,"p_lat": number | null,"p_lng": number | null }; Returns: string
                           },
"revisi_kunjungan":
{ Args: { "p_alasan": string,"p_hitung": Json,"p_nota_id": string,"p_versi": number }; Returns: number
                           },
"bayar_tagihan":
{ Args: { "p_bukti_path"?: string,"p_catatan"?: string,"p_metode": Database["public"]['Enums']["metode_bayar"],"p_nota_id": string }; Returns: number
                           },
"terima_tagihan":
{ Args: { "p_metode"?: Database["public"]['Enums']["metode_bayar"],"p_nota_id": string }; Returns: number
                           },
"tolak_bayar_tagihan":
{ Args: { "p_alasan"?: string,"p_nota_id": string }; Returns: number
                           },
"penilaian_toko":
{ Args: { "p_ids": string[] }; Returns: {
              "id": string,"kunjungan": number,"jumlah_umkm": number,"persen_laku": number | null,"persen_tepat": number | null,"umkm_bertahan": number,"cukup": boolean
            }[]
                           },
"penilaian_produk":
{ Args: { "p_ids": string[] }; Returns: {
              "id": string,"kunjungan": number,"jumlah_toko": number,"persen_laku": number | null,"laku_per_minggu": number | null,"toko_lanjut": number,"persen_tepat_ambil": number | null,"cukup": boolean,"per_jenis": Json
            }[]
                           },
"ajak_titip":
{ Args: { "p_pesan"?: string,"p_produk_id"?: string,"p_umkm_id": string }; Returns: string
                           },
"ajukan_kemitraan":
{ Args: { "p_aturan_retur"?: string,"p_catatan"?: string,"p_item": Json,"p_jatuh_tempo_hari"?: number,"p_jatuh_tempo_tanggal"?: number,"p_jenis_jatuh_tempo": Database["public"]['Enums']["jenis_jatuh_tempo"],"p_pesan"?: string,"p_toko_id": string }; Returns: string
                           },
"ajukan_verifikasi":
{ Args: { "p_ktp_path": string,"p_nama_ktp": string,"p_nik": string }; Returns: string
                           },
"akhiri_kemitraan":
{ Args: { "p_kemitraan_id": string }; Returns: undefined
                           },
"akun_pasangan_demo":
{ Args: Record<PropertyKey, never>; Returns: {
              "email": string,"nama": string,"peran": Database["public"]['Enums']["peran_pengguna"]
            }[]
                           },
"batalkan_pengajuan":
{ Args: { "p_kemitraan_id": string }; Returns: undefined
                           },
"belum_diterima":
{ Args: { "p_alasan"?: string,"p_nota_id": string }; Returns: undefined
                           },
"buat_produk":
{ Args: { "p_foto_path"?: string,"p_harga_jual": number,"p_harga_setor_standar": number,"p_kategori": Database["public"]['Enums']["kategori_produk"],"p_masa_simpan_hari": number,"p_modal"?: number,"p_nama": string,"p_no_pirt"?: string,"p_sertifikat_halal"?: string }; Returns: string
                           },
"buat_surat_titip":
{ Args: { "p_akurasi": number,"p_catatan": string,"p_id_permintaan": string,"p_item": Json,"p_kemitraan_id": string,"p_lat": number,"p_lng": number }; Returns: string
                           },
"buat_tautan_nota":
{ Args: { "p_nota_id": string }; Returns: string
                           },
"cabut_verifikasi":
{ Args: { "p_alasan": string,"p_pengguna_id": string }; Returns: undefined
                           },
"cari_toko_radius":
{ Args: { "p_radius_km": number }; Returns: {
              "id": string,"jarak_m": number,"lat": number,"lng": number
            }[]
                           },
"catat_toko_mandiri":
{ Args: { "p_alamat"?: string,"p_aturan_retur"?: string,"p_catatan"?: string,"p_catatan_toko"?: string,"p_item": Json,"p_jatuh_tempo_hari"?: number,"p_jatuh_tempo_tanggal"?: number,"p_jenis_jatuh_tempo": Database["public"]['Enums']["jenis_jatuh_tempo"],"p_lat"?: number,"p_lng"?: number,"p_nama": string,"p_nama_pemilik"?: string,"p_no_wa"?: string }; Returns: string
                           },
"hitung_sisa":
{ Args: { "p_akurasi": number,"p_catatan": string,"p_id_permintaan": string,"p_input": Json,"p_kemitraan_id": string,"p_lat": number,"p_lng": number }; Returns: string
                           },
"klaim_toko_mandiri":
{ Args: { "p_token": string }; Returns: string
                           },
"konfirmasi_lewat_tautan":
{ Args: { "p_token": string,"p_versi": number }; Returns: Json
                           },
"konfirmasi_nota":
{ Args: { "p_nota_id": string,"p_versi": number }; Returns: undefined
                           },
"kontrak_berlaku":
{ Args: { "p_kemitraan_id": string,"p_pada"?: string }; Returns: {
              "alasan_tolak": string | null,
"aturan_retur": string,
"berlaku_sejak": string | null,
"catatan": string | null,
"dibuat_pada": string,
"disetujui_toko_pada": string | null,
"disetujui_umkm_pada": string | null,
"ditolak_oleh": string | null,
"ditolak_pada": string | null,
"diusulkan_oleh": string,
"id": string,
"jatuh_tempo_hari": number | null,
"jatuh_tempo_tanggal": number | null,
"jenis_jatuh_tempo": Database["public"]['Enums']["jenis_jatuh_tempo"],
"kemitraan_id": string,
"versi": number
            }
                          SetofOptions: {
        from: "*"
        to: "kontrak"
        isOneToOne: true
        isSetofReturn: true
      } },
"label_aktif":
{ Args: Record<PropertyKey, never>; Returns: {
              "berlaku_sampai": string,"mulai_pada": string,"umkm_id": string
            }[]
                           },
"laporkan_profil":
{ Args: { "p_alasan": Database["public"]['Enums']["alasan_laporan"],"p_catatan"?: string,"p_terlapor_id": string }; Returns: string
                           },
"lihat_tautan_nota":
{ Args: { "p_token": string }; Returns: Json
                           },
"lokasi_cari_saya":
{ Args: Record<PropertyKey, never>; Returns: {
              "lat": number,"lng": number
            }[]
                           },
"pilih_peran":
{ Args: { "p_peran": Database["public"]['Enums']["peran_pengguna"] }; Returns: undefined
                           },
"putuskan_verifikasi":
{ Args: { "p_alasan"?: string,"p_id": string,"p_setuju": boolean }; Returns: string
                           },
"rawat_label_merintis":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"reputasi_ringkas":
{ Args: { "p_ids": (string)[],"p_peran": string }; Returns: {
              "id": string,"jumlah_nota": number,"persen": number
            }[]
                           },
"revisi_hitung_sisa":
{ Args: { "p_alasan": string,"p_input": Json,"p_nota_id": string,"p_versi": number }; Returns: number
                           },
"sanggah_lewat_tautan":
{ Args: { "p_alasan": string,"p_token": string,"p_versi": number }; Returns: Json
                           },
"sanggah_nota":
{ Args: { "p_alasan": string,"p_nota_id": string,"p_versi": number }; Returns: undefined
                           },
"setujui_kontrak":
{ Args: { "p_kontrak_id": string }; Returns: undefined
                           },
"simpan_profil_toko":
{ Args: { "p_alamat": string,"p_foto_depan_path"?: string,"p_jadwal_setor"?: Database["public"]['Enums']["jadwal_setor"],"p_jenis": Database["public"]['Enums']["jenis_toko"],"p_kapasitas_rak"?: Database["public"]['Enums']["kapasitas_rak"],"p_kategori_diterima": (Database["public"]['Enums']["kategori_produk"])[],"p_kelurahan": string,"p_keterangan_lokasi"?: string,"p_komisi_persen"?: number,"p_kota": string,"p_lat"?: number,"p_lng"?: number,"p_nama": string }; Returns: undefined
                           },
"simpan_profil_umkm":
{ Args: { "p_alamat"?: string,"p_kelurahan": string,"p_kota": string,"p_lama_usaha": Database["public"]['Enums']["lama_usaha"],"p_lat"?: number,"p_lng"?: number,"p_nama_usaha": string,"p_rentang_omzet": Database["public"]['Enums']["rentang_omzet"] }; Returns: undefined
                           },
"tandai_bayar_lewat_tautan":
{ Args: { "p_catatan"?: string,"p_metode": Database["public"]['Enums']["metode_bayar"],"p_token": string }; Returns: Json
                           },
"tandai_sudah_bayar":
{ Args: { "p_bukti_path"?: string,"p_catatan"?: string,"p_metode": Database["public"]['Enums']["metode_bayar"],"p_nota_id": string }; Returns: string
                           },
"tangani_laporan":
{ Args: { "p_catatan"?: string,"p_id": string,"p_status": Database["public"]['Enums']["status_laporan"] }; Returns: undefined
                           },
"tolak_ajakan":
{ Args: { "p_ajakan_id": string }; Returns: undefined
                           },
"tolak_kontrak":
{ Args: { "p_alasan"?: string,"p_kontrak_id": string }; Returns: undefined
                           },
"uang_sudah_diterima":
{ Args: { "p_metode"?: Database["public"]['Enums']["metode_bayar"],"p_nota_id": string }; Returns: undefined
                           },
"ubah_pengaturan":
{ Args: { "p_kunci": string,"p_nilai": Json }; Returns: undefined
                           },
"ubah_produk":
{ Args: { "p_foto_path"?: string,"p_harga_jual": number,"p_harga_setor_standar": number,"p_id": string,"p_kategori": Database["public"]['Enums']["kategori_produk"],"p_masa_simpan_hari": number,"p_modal"?: number,"p_nama": string,"p_no_pirt"?: string,"p_sertifikat_halal"?: string }; Returns: undefined
                           },
"ubah_toko_mandiri":
{ Args: { "p_alamat"?: string,"p_catatan_toko"?: string,"p_lat"?: number,"p_lng"?: number,"p_nama": string,"p_nama_pemilik"?: string,"p_no_wa"?: string,"p_toko_mandiri_id": string }; Returns: undefined
                           },
"usulkan_perubahan_kontrak":
{ Args: { "p_aturan_retur"?: string,"p_catatan"?: string,"p_item": Json,"p_jatuh_tempo_hari"?: number,"p_jatuh_tempo_tanggal"?: number,"p_jenis_jatuh_tempo": Database["public"]['Enums']["jenis_jatuh_tempo"],"p_kemitraan_id": string }; Returns: string
                           }
          }
          Enums: {
            "alasan_laporan": "alamat_salah"|"tutup_permanen"|"data_palsu"|"perilaku_buruk"|"lainnya","jadwal_setor": "harian"|"mingguan"|"dua_mingguan","jenis_jatuh_tempo": "saat_kunjungan"|"h_plus"|"tanggal_tetap"|"mingguan","jenis_peristiwa_nota": "terbit"|"dikonfirmasi"|"disanggah"|"direvisi"|"ditandai_bayar"|"uang_diterima"|"belum_diterima"|"lunas_otomatis","jenis_toko": "kafe"|"kantin"|"koperasi"|"oleh_oleh"|"warung"|"minimarket"|"lainnya","kapasitas_rak": "kurang_30"|"30_50"|"lebih_50","kategori_produk": "camilan"|"kue_basah"|"kue_kering"|"minuman"|"makanan_berat"|"lainnya","lama_usaha": "kurang_1_tahun"|"1_2_tahun"|"lebih_2_tahun","metode_bayar": "transfer"|"tunai","peran_pengguna": "umkm"|"toko","rentang_omzet": "kurang_5_juta"|"5_25_juta"|"lebih_25_juta","status_kemitraan": "diajukan"|"aktif"|"ditolak"|"berakhir","status_laporan": "baru"|"ditindaklanjuti"|"diabaikan","status_lokasi": "sesuai"|"di_luar_area"|"tidak_tersedia","status_nota": "menunggu_konfirmasi"|"disanggah"|"belum_dibayar"|"dibayar_menurut_toko"|"bermasalah"|"lunas","status_pembayaran": "menunggu"|"diterima"|"ditolak","status_verifikasi": "menunggu"|"disetujui"|"ditolak"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "alasan_laporan": ["alamat_salah", "tutup_permanen", "data_palsu", "perilaku_buruk", "lainnya"],"jadwal_setor": ["harian", "mingguan", "dua_mingguan"],"jenis_jatuh_tempo": ["saat_kunjungan", "h_plus", "tanggal_tetap", "mingguan"],"jenis_peristiwa_nota": ["terbit", "dikonfirmasi", "disanggah", "direvisi", "ditandai_bayar", "uang_diterima", "belum_diterima", "lunas_otomatis"],"jenis_toko": ["kafe", "kantin", "koperasi", "oleh_oleh", "warung", "minimarket", "lainnya"],"kapasitas_rak": ["kurang_30", "30_50", "lebih_50"],"kategori_produk": ["camilan", "kue_basah", "kue_kering", "minuman", "makanan_berat", "lainnya"],"lama_usaha": ["kurang_1_tahun", "1_2_tahun", "lebih_2_tahun"],"metode_bayar": ["transfer", "tunai"],"peran_pengguna": ["umkm", "toko"],"rentang_omzet": ["kurang_5_juta", "5_25_juta", "lebih_25_juta"],"status_kemitraan": ["diajukan", "aktif", "ditolak", "berakhir"],"status_laporan": ["baru", "ditindaklanjuti", "diabaikan"],"status_lokasi": ["sesuai", "di_luar_area", "tidak_tersedia"],"status_nota": ["menunggu_konfirmasi", "disanggah", "belum_dibayar", "dibayar_menurut_toko", "bermasalah", "lunas"],"status_pembayaran": ["menunggu", "diterima", "ditolak"],"status_verifikasi": ["menunggu", "disetujui", "ditolak"]
          }
        }
} as const
