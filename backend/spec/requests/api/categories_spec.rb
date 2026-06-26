require 'rails_helper'

RSpec.describe "Api::Categories", type: :request do
  describe "GET /api/categories" do
    let!(:food) { Category.create!(name: "Food") }
    let!(:transport) { Category.create!(name: "Transport") }
    let!(:supplies) { Category.create!(name: "Supplies") }

    it "returns all active categories" do
      get "/api/categories"

      expect(response).to have_http_status(:success)
      json = JSON.parse(response.body)
      expect(json.length).to eq(3)
      expect(json.map { |c| c["name"] }).to include("Food", "Transport", "Supplies")
    end

    it "returns categories in alphabetical order" do
      get "/api/categories"

      json = JSON.parse(response.body)
      expect(json.map { |c| c["name"] }).to eq([ "Food", "Supplies", "Transport" ])
    end

    it "does not return soft deleted categories" do
      transport.soft_delete

      get "/api/categories"

      json = JSON.parse(response.body)
      expect(json.map { |c| c["name"] }).not_to include("Transport")
    end
  end

  describe "POST /api/categories" do
    context "with valid parameters" do
      it "creates a new category" do
        expect {
          post "/api/categories", params: { category: { name: "Savings" } }, as: :json
        }.to change(Category, :count).by(1)

        expect(response).to have_http_status(:created)
        json = JSON.parse(response.body)
        expect(json["name"]).to eq("Savings")
      end
    end

    context "with invalid parameters" do
      it "returns error for duplicate category name" do
        Category.create!(name: "Food")

        expect {
          post "/api/categories", params: { category: { name: "Food" } }, as: :json
        }.to change(Category, :count).by(0)

        expect(response).to have_http_status(:unprocessable_entity)
      end
    end
  end

  describe "PUT /api/categories/:id" do
    let!(:category) { Category.create!(name: "Food") }

    it "updates the category name" do
      put "/api/categories/#{category.id}", params: { category: { name: "Food & Drinks" } }, as: :json

      expect(response).to have_http_status(:success)
      json = JSON.parse(response.body)
      expect(json["name"]).to eq("Food & Drinks")
    end

    it "returns error for duplicate name" do
      Category.create!(name: "Transport")

      put "/api/categories/#{category.id}", params: { category: { name: "Transport" } }, as: :json

      expect(response).to have_http_status(:unprocessable_entity)
    end
  end

  describe "DELETE /api/categories/:id" do
    let!(:category) { Category.create!(name: "Food") }

    it "soft deletes the category" do
      delete "/api/categories/#{category.id}"

      expect(response).to have_http_status(:success)
      json = JSON.parse(response.body)
      expect(json["message"]).to eq("Category deleted successfully")
      expect(category.reload.deleted_at).not_to be_nil
    end

    it "does not return soft deleted category in index" do
      delete "/api/categories/#{category.id}"

      get "/api/categories"

      json = JSON.parse(response.body)
      expect(json.map { |c| c["name"] }).not_to include("Food")
    end
  end
end