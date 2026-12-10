import {
  IsDefined,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";
import { SanitizeHtml } from "../../common/decorators/sanitize-html.decorator";
import { FireInputsDto } from "./fire-inputs.dto";

export class CreateFireScenarioDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @SanitizeHtml()
  name: string;

  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => FireInputsDto)
  inputs: FireInputsDto;
}

export class UpdateFireScenarioDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @SanitizeHtml()
  name?: string;

  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => FireInputsDto)
  inputs?: FireInputsDto;
}
