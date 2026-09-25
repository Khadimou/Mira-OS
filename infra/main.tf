# MIRA OS — Infrastructure AWS
# Terraform root module

terraform {
  required_version = ">= 1.6"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  # Remote state — activer quand le bucket S3 sera créé
  # backend "s3" {
  #   bucket = "mira-os-terraform-state"
  #   key    = "mira-os/terraform.tfstate"
  #   region = "eu-west-1"
  # }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project     = "mira-os"
      Environment = var.environment
      ManagedBy   = "terraform"
    }
  }
}
