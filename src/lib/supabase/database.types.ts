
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
            "media": {
                  Row: {
                    "byte_size": number,"caption": string,"created_at": string,"created_by": string | null,"height": number,"id": string,"kind": string,"place_id": string,"storage_path": string,"thumb_path": string,"trip_id": string,"width": number
                  }
                  ComputedFields: never
                  Insert: {
                    "byte_size": number,"caption"?: string,"created_at"?: string,"created_by"?: string | null,"height": number,"id"?: string,"kind"?: string,"place_id": string,"storage_path": string,"thumb_path": string,"trip_id": string,"width": number
                  }
                  Update: {
                    "byte_size"?: number,"caption"?: string,"created_at"?: string,"created_by"?: string | null,"height"?: number,"id"?: string,"kind"?: string,"place_id"?: string,"storage_path"?: string,"thumb_path"?: string,"trip_id"?: string,"width"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "media_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "media_place_in_trip"
      columns: ["place_id","trip_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id","trip_id"]
    },{
      foreignKeyName: "media_trip_id_fkey"
      columns: ["trip_id"]
isOneToOne: false
      referencedRelation: "trips"
      referencedColumns: ["id"]
    }
                  ]
                },"places": {
                  Row: {
                    "category": string,"color": string,"coords_cached_at": string | null,"created_at": string,"created_by": string | null,"google_place_id": string | null,"id": string,"lat": number | null,"lng": number | null,"note_json": NonNullable<Json>,"note_version": number,"title": string,"trip_id": string,"updated_at": string,"visited": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string,"color"?: string,"coords_cached_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"google_place_id"?: string | null,"id"?: string,"lat"?: number | null,"lng"?: number | null,"note_json"?: NonNullable<Json>,"note_version"?: number,"title": string,"trip_id": string,"updated_at"?: string,"visited"?: boolean
                  }
                  Update: {
                    "category"?: string,"color"?: string,"coords_cached_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"google_place_id"?: string | null,"id"?: string,"lat"?: number | null,"lng"?: number | null,"note_json"?: NonNullable<Json>,"note_version"?: number,"title"?: string,"trip_id"?: string,"updated_at"?: string,"visited"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "places_trip_id_fkey"
      columns: ["trip_id"]
isOneToOne: false
      referencedRelation: "trips"
      referencedColumns: ["id"]
    }
                  ]
                },"trip_members": {
                  Row: {
                    "created_at": string,"email": string,"role": string,"trip_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"role": string,"trip_id": string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"role"?: string,"trip_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "trip_members_trip_id_fkey"
      columns: ["trip_id"]
isOneToOne: false
      referencedRelation: "trips"
      referencedColumns: ["id"]
    }
                  ]
                },"trip_views": {
                  Row: {
                    "center_lat": number | null,"center_lng": number | null,"map_type": string,"transit_prefs": NonNullable<Json>,"trip_id": string,"updated_at": string,"user_id": string,"zoom": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "center_lat"?: number | null,"center_lng"?: number | null,"map_type"?: string,"transit_prefs"?: NonNullable<Json>,"trip_id": string,"updated_at"?: string,"user_id"?: string,"zoom"?: number | null
                  }
                  Update: {
                    "center_lat"?: number | null,"center_lng"?: number | null,"map_type"?: string,"transit_prefs"?: NonNullable<Json>,"trip_id"?: string,"updated_at"?: string,"user_id"?: string,"zoom"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "trip_views_trip_id_fkey"
      columns: ["trip_id"]
isOneToOne: false
      referencedRelation: "trips"
      referencedColumns: ["id"]
    }
                  ]
                },"trips": {
                  Row: {
                    "cover_media_id": string | null,"created_at": string,"end_date": string | null,"id": string,"name": string,"note_json": NonNullable<Json>,"note_version": number,"owner_id": string,"start_date": string | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cover_media_id"?: string | null,"created_at"?: string,"end_date"?: string | null,"id"?: string,"name": string,"note_json"?: NonNullable<Json>,"note_version"?: number,"owner_id"?: string,"start_date"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "cover_media_id"?: string | null,"created_at"?: string,"end_date"?: string | null,"id"?: string,"name"?: string,"note_json"?: NonNullable<Json>,"note_version"?: number,"owner_id"?: string,"start_date"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "trips_cover_media_id_fkey"
      columns: ["cover_media_id"]
isOneToOne: false
      referencedRelation: "media"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "duplicate_trip":
{ Args: { "p_name": string,"p_trip": string }; Returns: string
                           },
"my_access":
{ Args: Record<PropertyKey, never>; Returns: {
              "can_create_trips": boolean,"is_super": boolean
            }[]
                           },
"my_trip_role":
{ Args: { "p_trip": string }; Returns: string
                           },
"ping":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"save_place_note":
{ Args: { "p_document": Json,"p_expected_version": number,"p_place": string,"p_trip": string }; Returns: Json
                           },
"save_trip_note":
{ Args: { "p_document": Json,"p_expected_version": number,"p_trip": string }; Returns: Json
                           },
"set_access_lists":
{ Args: { "p_owners": (string)[],"p_super": string }; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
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
            
          }
        }
} as const
